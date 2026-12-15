import { MeshLambertMaterial, type Mesh } from 'three'
import { expect, test, vi } from 'vitest'
import { AlpineRockPalette } from '../src/render/alpine-rock-palette'
import { DetailRange } from '../src/render/detail-range'
import { DistantConstructions } from '../src/render/distant-constructions'
import { LodCoverage } from '../src/render/lod-coverage'
import { Block } from '../src/world/block-ids'
import type { ConstructionReply, ConstructionRequest } from '../src/world/construction-overview.worker'
import { cellIndex, type Vec3 } from '../src/world/grid'
import { ATLAS_TILES, faceTile } from '../src/world/tiles'
import { World } from '../src/world/world'

test('only the latest construction reply reaches the scene, including after a duplicate worker message', async () => {
  const replies: ConstructionReply[] = []
  const scope = {
    onmessage: undefined as ((event: { data: ConstructionRequest }) => void) | undefined,
    postMessage(reply: ConstructionReply, transfer: ArrayBuffer[]) {
      replies.push(structuredClone(reply, { transfer }))
      expect(transfer).toHaveLength(6)
      expect(transfer.every(buffer => buffer.byteLength === 0)).toBe(true)
    },
  }
  let reply: (data: ConstructionReply) => void
  const terminate = vi.fn()
  vi.stubGlobal('self', scope)
  vi.stubGlobal('Worker', class {
    onmessage!: (event: { data: ConstructionReply }) => void
    terminate = terminate
    constructor() { reply = data => this.onmessage({ data }) }
    postMessage(data: ConstructionRequest, transfer: ArrayBuffer[] = []) {
      scope.onmessage!({ data: structuredClone(data, { transfer }) })
    }
  })
  const material = new MeshLambertMaterial()
  const palette = new AlpineRockPalette(new Uint8Array(ATLAS_TILES ** 2 * 3).fill(255))
  const view = new DistantConstructions(palette, material, new DetailRange(), new LodCoverage())
  const eye: Vec3 = [-2, 701, 1]
  const at = cellIndex(...eye)
  const world = new World('test', 'Morgenbucht')
  try {
    await import('../src/world/construction-overview.worker')
    view.setSource(world)
    world.onBlockDelta!(at, Block.Stone)
    view.update(0, eye, false)
    world.onBlockDelta!(at, Block.Marble)
    expect(replies).toHaveLength(1)
    reply!(replies[0])
    expect(view.object.children).toHaveLength(0)
    view.update(.02, eye, false)
    expect(replies).toHaveLength(1)
    view.update(.04, eye, false)
    expect(replies).toHaveLength(2)
    reply!(replies[0])
    reply!(replies[1])
    expect(view.object.children).toHaveLength(1)
    const mesh = view.object.children[0] as Mesh
    expect(mesh.geometry.getIndex()!.count).toBe(36)
    expect(mesh.position.toArray()).toEqual([-32, 672, 0])
    expect(mesh.geometry.getAttribute('constructionTile').getX(0)).toBe(faceTile(Block.Marble, 0))
    const disposed = vi.fn()
    mesh.geometry.addEventListener('dispose', disposed)
    world.onBlockDelta!(at, Block.Air)
    expect(disposed).toHaveBeenCalledOnce()
    expect(view.object.children).toHaveLength(0)
    view.setSource()
    expect(terminate).toHaveBeenCalledOnce()
    expect(world.onBlockDelta).toBeUndefined()
    reply!(replies[1])
    expect(view.object.children).toHaveLength(0)
  } finally {
    view.setSource()
    material.dispose()
    palette.uniforms.alpineRockLookup.value.dispose()
    vi.unstubAllGlobals()
  }
})
