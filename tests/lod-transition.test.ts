import { MeshLambertMaterial, Texture, type Mesh } from 'three'
import { expect, test, vi } from 'vitest'
import { AlpineRockPalette } from '../src/render/alpine-rock-palette'
import { DetailRange } from '../src/render/detail-range'
import { distantLand } from '../src/render/distant-land'
import { makeAtmosphere } from '../src/render/environment'
import { GroundMist } from '../src/render/ground-mist'
import { GroundSnow } from '../src/render/ground-snow'
import { LodGround } from '../src/render/lod-ground'
import { Precipitation } from '../src/render/precipitation'
import { TerrainFog } from '../src/render/terrain-fog'
import { TerrainTransitionView } from '../src/render/terrain-transition'
import { UnderwaterView } from '../src/render/underwater'
import type { OverviewReply, OverviewRequest } from '../src/world/terrain-overview.worker'
import { lodBoundary, LodCoverage } from '../src/render/lod-coverage'
import { VoyageFade } from '../src/render/voyage-fade'
import { GENERATOR_VERSION, MIN_Y, SIZE } from '../src/world/grid'
import { Block } from '../src/world/block-ids'
import { SUBMERGED_EDGE, overviewEdgeHeight, overviewEdges } from '../src/world/overview-edges'
import { terrainAppearance } from '../src/world/terrain-appearance'
import { terrainOverview } from '../src/world/terrain-overview'
import { World } from '../src/world/world'
import { TerrainTransition } from '../src/world/terrain-transition'
import { ATLAS_TILES } from '../src/world/tiles'

test('the filtered edge straddles the exact column boundary and fades on both sides', () => {
  const side = 8
  const mask = Uint8Array.from({ length: side ** 2 }, (_, i) => i % side < side / 2 ? 255 : 0)
  const edge = new Uint8Array(mask.length)
  lodBoundary(mask, edge, side)
  expect([...edge.subarray(0, side)]).toEqual([255, 234, 191, 149, 106, 64, 21, 0])
  expect([...mask.subarray(0, side)]).toEqual([255, 255, 255, 255, 0, 0, 0, 0])
  expect(edge[3] + edge[4]).toBe(255)
})

test('unload and island switch update the transition independently of mesh rebuilds', () => {
  const coverage = new LodCoverage()
  coverage.reset(SIZE * 4)
  expect(coverage.setColumn(-1, 0, true)).toBe(true)
  coverage.update()
  expect(coverage.mask.value!.image.data![9]).toBe(255)
  expect(coverage.edge.value!.image.data![9]).toBeGreaterThan(127)
  expect(coverage.edge.value!.image.data![10]).toBeLessThan(128)
  expect(coverage.setColumn(-1, 0, true)).toBe(false)
  expect(coverage.water.value!.image.data![9]).toBe(255)
  expect(coverage.setColumn(-1, 0, true, true)).toBe(false)
  coverage.update()
  expect(coverage.water.value!.image.data![9]).toBe(0)
  expect(coverage.mask.value!.image.data![9]).toBe(255)
  expect(coverage.setColumn(-1, 0, false)).toBe(true)
  coverage.update()
  expect(coverage.edge.value!.image.data!.every(value => value === 0)).toBe(true)
  coverage.reset()
  expect(coverage.mask.value).toBeNull()
  expect(coverage.edge.value).toBeNull()
})

test('the color guide keeps shared endpoints and encodes tall slopes without quantizing heights', () => {
  const heights = Int16Array.from({ length: 81 }, (_, i) => i === 80 ? 960 : i === 4 ? -40 : 420)
  const guide = terrainAppearance(9, 1, heights, (i, pixels, offset) => { pixels[offset] = i })
  expect(guide.side).toBe(3)
  expect(Array.from(guide.albedo).filter((_, i) => i % 4 === 0)).toEqual([0, 4, 8, 36, 40, 44, 72, 76, 80])
  const getHeight = (index: number) => guide.elevation[index * 2] + guide.elevation[index * 2 + 1] * 256 + MIN_Y
  expect([getHeight(0), getHeight(1), getHeight(8)]).toEqual([421, -39, 961])
})

test('the far edge interpolates the rendered outline across a skipped midpoint', () => {
  const side = 9
  const used = new Int32Array(side ** 2).fill(-1)
  const heights = new Int16Array(used.length).fill(47)
  for (const x of [0, 2, 4, 6, 8]) used[4 * side + x] = x
  heights[4 * side + 2] = 63
  heights[4 * side + 1] = 914
  const edges = overviewEdges(used, heights, side, 8)
  expect(overviewEdgeHeight(edges, 8, 32)).toBe(56)
  expect(overviewEdgeHeight(edges, 12, 32)).toBe(60)
  expect(overviewEdgeHeight(edges, 48, 16)).toBe(SUBMERGED_EDGE)
})

test('a transition strip fits the overview and only stitches published terrain', () => {
  const side = 9, width = 64
  const heights = new Int16Array(side ** 2).fill(47)
  const edges = overviewEdges(new Int32Array(heights.length), heights, side, 8)
  const appearance = terrainAppearance(side, 8, heights, () => {})
  const palette = new Uint8Array(ATLAS_TILES ** 2 * 3).fill(100)
  const covered = new Uint8Array(16)
  covered[5] = 255
  let voxelHeight: number | undefined = 50
  const blend = new TerrainTransition(width, { edges, appearance }, palette, () => [42, Block.Stone],
    (x, z) => x === -1 && z === -10 ? voxelHeight : undefined)
  const mesh = blend.build(covered)
  expect([...mesh.mask]).toEqual([255, 255, 255, 0, 255, 0, 255, 0, 255, 255, 255, 0, 0, 0, 0, 0])
  const at = (x: number, z: number) => mesh.positions.flatMap((value, i) =>
    i % 3 === 0 && value === x && mesh.positions[i + 2] === z ? [mesh.positions[i + 1]] : [])
  expect(at(16, -10)).not.toHaveLength(0)
  expect(at(16, -10).every(height => height === 48)).toBe(true)
  expect(at(0, -8)).toContain(43)
  expect(at(0, -10)).toContain(50)
  voxelHeight = undefined
  blend.invalidateVoxel(-1, -1)
  const edited = blend.build(covered)
  expect(edited.indices).toHaveLength(mesh.indices.length - 6)
  expect(edited.mask).toEqual(mesh.mask)
  expect(blend.build(new Uint8Array(16)).indices).toHaveLength(0)
})

test('coverage changes only invalidate transition patches in their own neighborhood', () => {
  const width = 128, side = 17
  const heights = new Int16Array(side ** 2).fill(47)
  const edges = overviewEdges(new Int32Array(heights.length), heights, side, 8)
  const appearance = terrainAppearance(side, 8, heights, () => {})
  const palette = new Uint8Array(ATLAS_TILES ** 2 * 3).fill(100)
  const covered = new Uint8Array(64)
  covered[1 + 8] = covered[6 + 6 * 8] = 255
  const transition = new TerrainTransition(width, { edges, appearance }, palette, () => [42, Block.Stone])
  const distant = transition.patchAt(covered, 6, 5)
  expect(distant?.indices.length).toBeGreaterThan(0)
  expect(transition.patchAt(covered, 1, 0)?.indices.length).toBeGreaterThan(0)
  covered[1] = 255
  expect(transition.patchAt(covered, 1, 0)).toBeUndefined()
  expect(transition.patchAt(covered, 6, 5)).toBe(distant)
  covered[1] = covered[1 + 8] = 0
  expect(transition.patchAt(covered, 2, 0)).toBeUndefined()
  expect(transition.patchAt(covered, 6, 5)).toBe(distant)
})

test('the overview worker transfers shared terrain ranges and the height reference for the next level', async () => {
  const received: OverviewReply[] = []
  const worker = {
    onmessage: undefined as ((event: { data: OverviewRequest }) => void) | undefined,
    postMessage(reply: OverviewReply, transfer: ArrayBuffer[]) {
      received.push(structuredClone(reply, { transfer }))
      expect(transfer.every(buffer => buffer.byteLength === 0)).toBe(true)
    },
  }
  vi.stubGlobal('self', worker)
  try {
    await import('../src/world/terrain-overview.worker')
    worker.onmessage!({ data: { seed: 'Morgenbucht', generator: GENERATOR_VERSION, width: 256, depth: 256,
      shape: 'oval', biome: 'temperate', palette: new Uint8Array(ATLAS_TILES ** 2 * 3), quality: 'high',
      boot: false, survey: false } })
  } finally {
    vi.unstubAllGlobals()
  }
  expect(received).toHaveLength(1)
  const data = received[0].terrain!
  expect(data.appearance.base).toBe(MIN_Y)
  expect(data.edges.span).toBe(SIZE)
  expect(data.edges.floor).toBe(SUBMERGED_EDGE)
  const material = new MeshLambertMaterial()
  const land = distantLand(data, material)
  const meshes = land.children as Mesh[]
  expect(meshes.length).toBeGreaterThan(1)
  expect(meshes).toHaveLength(data.regions.length)
  for (const [i, mesh] of meshes.entries()) {
    const geometry = mesh.geometry
    const region = data.regions[i]
    expect(geometry.getAttribute('position').array).toBe(data.positions)
    expect(geometry.getIndex()!.array.buffer).toBe(data.indices.buffer)
    expect(geometry.getIndex()!.count).toBe(region.end - region.start)
    expect(geometry.boundingBox!.min.y).toBe(region.minY - 3)
  }
  for (const mesh of meshes) mesh.geometry.dispose()
  material.dispose()
})

test('a deferred transition publishes geometry and coverage together and withdraws them on unload', () => {
  const world = new World('test', 'Morgenbucht', [], GENERATOR_VERSION, false, undefined, 256)
  const palette = new Uint8Array(ATLAS_TILES ** 2 * 3)
  const coverage = new LodCoverage(), detail = new DetailRange()
  const atmosphere = makeAtmosphere(), { ground } = new Precipitation()
  const fog = new TerrainFog(atmosphere, new UnderwaterView(), new GroundMist(ground, atmosphere.mistColor))
  const atlas = new Texture()
  const shadows = new LodGround(coverage, palette, detail).rayShadows
  const view = new TerrainTransitionView(new AlpineRockPalette(palette), atlas, new VoyageFade(),
    detail, coverage, new GroundSnow(ground), fog, shadows, true)
  coverage.reset(256)
  coverage.setColumn(0, 0, true)
  view.setSource(world, terrainOverview(world.terrain, palette))
  const mask = view.uniforms.transitionCoverage.value!.image.data!
  const clock = vi.spyOn(performance, 'now').mockReturnValueOnce(0).mockReturnValue(5)
  try {
    view.update(true)
    expect(view.object.children).toHaveLength(0)
    expect(mask.some(Boolean)).toBe(false)
    view.update(true)
    const meshes = view.object.children as Mesh[]
    expect(meshes.length).toBeGreaterThan(0)
    const visible = new Set(meshes.flatMap(mesh => Array.from(mesh.geometry.getAttribute('transitionColumn').array)))
    expect(Array.from(mask, (_, i) => visible.has(i) ? 255 : 0)).toEqual(Array.from(mask))
    detail.update([500, 100, 500], 1)
    view.update(true)
    expect(mask.some(Boolean)).toBe(false)
    detail.update([0, 0, 0], 256)
    view.update(true)
    expect(mask.some(Boolean)).toBe(true)
    coverage.setColumn(0, 0, false)
    view.coverageChanged(0, 0)
    view.update(true)
    expect(view.object.children).toHaveLength(0)
    expect(view.uniforms.transitionActive.value).toBe(false)
    expect(mask.some(Boolean)).toBe(false)
  } finally {
    clock.mockRestore()
    view.setSource()
    coverage.reset()
    atlas.dispose()
  }
})
