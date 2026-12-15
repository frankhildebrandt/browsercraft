import { expect, test, vi } from 'vitest'
import fackelgang from '../scenes/fackelgang'
import { torchLight } from '../src/blocks/definitions/basic/torch'
import type { FireSource } from '../src/game/fire'
import type { LightFieldRequest, LightFieldResult } from '../src/render/light-field-request'
import { TerrainLighting } from '../src/render/terrain-lighting'
import { Block } from '../src/world/block-ids'
import type { Vec3 } from '../src/world/grid'

test('the worker trades buffers with the texture, keeping the visible field attached and ignoring stale builds', async () => {
  // Transfer both directions, as a dedicated worker would, but deliver one job at a time to simulate a resize.
  const requests: LightFieldRequest[] = []
  let reply!: (event: { data: LightFieldResult }) => void
  let result!: LightFieldResult
  const scope = {
    onmessage: (_event: { data: LightFieldRequest }) => {},
    postMessage(message: LightFieldResult, transfer: ArrayBuffer[]) {
      result = structuredClone(message, { transfer })
      reply({ data: result })
    },
  }
  vi.stubGlobal('self', scope)
  vi.stubGlobal('Worker', class {
    set onmessage(handler: typeof reply) { reply = handler }
    postMessage(message: LightFieldRequest, transfer: ArrayBuffer[]) {
      requests.push(structuredClone(message, { transfer }))
    }
  })
  try {
    await import('../src/render/light-field.worker')
    const { scene } = fackelgang()
    const lights = new TerrainLighting()
    lights.runInBackground()
    lights.setSources(scene.world, scene.simulation.fire.sources())
    const pixels = () => lights.uniforms.terrainLightField.value.image.data!
    const build = (focus: Vec3) => lights.prepare(scene.world, focus, 0)
    const complete = () => {
      const data = requests.shift()!
      scope.onmessage({ data })
      expect(data.pixels.byteLength).toBe(0)
    }

    const original = pixels()
    build([3, 33, 2])
    build([20, 33, 2])
    expect(requests).toHaveLength(1)
    complete()
    expect(pixels()).toBe(result.pixels)
    expect(result.pixels.some(value => value > 0)).toBe(true)
    const first = pixels()
    build([20, 33, 2])
    expect(requests).toHaveLength(1)
    expect(original.byteLength).toBe(0)
    expect(first.byteLength).toBe(64 ** 3 * 4)
    expect(pixels()).toBe(first)
    complete()
    expect(pixels()).toBe(result.pixels)
    build([3, 33, 2])
    expect(first.byteLength).toBe(0)

    lights.configure(128, 64, true)
    build([3, 33, 2])
    complete()
    expect(lights.uniforms.terrainLightActive.value).toBe(false)
    complete()
    expect(lights.uniforms.terrainLightActive.value).toBe(true)
    expect(pixels()).toBe(result.pixels)
    expect(result.pixels.length).toBe(128 * 64 * 128 * 4)
    lights.setSources()
    expect(lights.uniforms.terrainLightActive.value).toBe(false)
  } finally {
    vi.unstubAllGlobals()
  }
})

test('only reachable columns trigger a worker build, including when a torch moves or goes out', () => {
  const requests: LightFieldRequest[] = []
  vi.stubGlobal('Worker', class {
    onmessage!: (event: { data: LightFieldResult }) => void
    postMessage(message: LightFieldRequest) {
      requests.push(message)
      this.onmessage({ data: { id: message.id, pixels: message.pixels } })
    }
  })
  try {
    const { scene: { world } } = fackelgang()
    for (const x of [1, 4]) world.acceptData(x, 0, world.request(x, 0).revision, world.terrain.generate(x, 0))
    const lighting = new TerrainLighting()
    lighting.configure(192, 64, true)
    lighting.runInBackground()
    const draw = (sources: FireSource[]) => {
      lighting.setSources(world, sources)
      lighting.prepare(world, [3, 33, 2], 0)
    }
    const near: FireSource = { cell: [1, 33, 2], light: torchLight, kind: 'torch' }
    draw([])
    expect(requests).toHaveLength(0)
    draw([near])
    expect(requests[0].keep).toContain('1,0')
    expect(requests[0].keep).not.toContain('4,0')
    expect(world.set(65, 75, 2, Block.Stone)).toBe(true)
    draw([near])
    expect(requests).toHaveLength(1)
    expect(world.set(17, 75, 2, Block.Stone)).toBe(true)
    draw([near])
    expect(requests).toHaveLength(2)
    draw([{ ...near, cell: [65, 33, 2] }])
    expect(requests[2].keep).toEqual(['4,0'])
    draw([])
    expect(requests).toHaveLength(3)
    expect(lighting.uniforms.terrainLightActive.value).toBe(false)
  } finally {
    vi.unstubAllGlobals()
  }
})

test('an invalid reply retries a build and a failed transfer falls back with the displayed buffer still attached', () => {
  const sent: LightFieldRequest[] = []
  const terminate = vi.fn()
  vi.stubGlobal('Worker', class {
    terminate = terminate
    onmessage!: (event: { data: LightFieldResult }) => void
    postMessage(request: LightFieldRequest) {
      sent.push(request)
      if (sent.length > 1) throw new Error('closed channel')
      this.onmessage({ data: { id: request.id, pixels: new Uint8Array(3) } })
    }
  })
  try {
    const { scene } = fackelgang()
    const lighting = new TerrainLighting()
    lighting.runInBackground()
    lighting.setSources(scene.world, scene.simulation.fire.sources())
    const draw = () => lighting.prepare(scene.world, [3, 33, 2], 0)
    draw()
    draw()
    expect(terminate).toHaveBeenCalledOnce()
    expect(sent).toHaveLength(2)
    expect(sent[1].columns).toEqual([])
    expect(lighting.uniforms.terrainLightActive.value).toBe(false)
    draw()
    expect(lighting.uniforms.terrainLightActive.value).toBe(true)
    expect(lighting.uniforms.terrainLightField.value.image.data!.byteLength).toBe(64 ** 3 * 4)
  } finally {
    vi.unstubAllGlobals()
  }
})
