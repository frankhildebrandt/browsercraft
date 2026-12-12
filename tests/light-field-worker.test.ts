import { expect, test, vi } from 'vitest'
import fackelgang from '../scenes/fackelgang'
import type { LightFieldRequest, LightFieldResult } from '../src/render/light-field-request'
import { TerrainLighting } from '../src/render/terrain-lighting'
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
    complete()
    expect(pixels()).toBe(result.pixels)
    expect(result.pixels.some(value => value > 0)).toBe(true)
    const first = pixels()
    build([20, 33, 2])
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
