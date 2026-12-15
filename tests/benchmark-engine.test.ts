import { afterEach, expect, test, vi } from 'vitest'
import { checkPixels, measure } from '../tools/bench/measure'
import { comparePixels } from '../tools/bench/stats'
import torbogen from '../scenes/torbogen'

const { read, done, native } = vi.hoisted(() => ({
  read: vi.fn(), done: vi.fn(async () => {}), native: vi.fn((enabled = false) => enabled),
}))

vi.mock('../tools/scenes/stage', () => ({
  DEFAULT_TIME: 108,
  SceneStage: class {
    renderer = {
      engine: 'webgl',
      output: { width: 1, height: 1, getContext: () => ({ readPixels: read }) },
      stats: { width: 100, height: 100, calls: 1, triangles: 2, renderTimes: {} },
      async useWebGpu(_failed: unknown, options: { nativeTerrain?: boolean }) {
        Object.assign(this, { engine: 'webgpu', nativeTerrain: native(options.nativeTerrain),
          webGpuDevice: { queue: { onSubmittedWorkDone: done } } })
      },
    }
    prepare() {}
    clock() { return 0 }
    draw() {}
  },
}))

afterEach(() => {
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})

const settings = { width: 100, height: 100, frames: 32, profiles: ['normal'] }

test.each([false, true])('only the active engine completes each timed batch, WebGPU=%s', async webgpu => {
  const scene = torbogen()
  const sync = webgpu ? done : read
  const single = await measure(scene, { ...settings, webgpu, batch: 1 })
  const waits = sync.mock.calls.length
  sync.mockClear()
  const grouped = await measure(scene, { ...settings, webgpu, batch: 8 })
  expect(grouped.engine).toBe(webgpu ? 'webgpu' : 'webgl')
  expect(grouped.nativeTerrain).toBe(false)
  expect(grouped.batchTerrain).toBe(webgpu ? 'pull' : false)
  expect(webgpu ? read : done).not.toHaveBeenCalled()
  expect(single.profiles[0].samples.frame).toHaveLength(32)
  expect(grouped.profiles[0].samples.frame).toHaveLength(4)
  expect(grouped.profiles[0].samples.cpu).toHaveLength(32)
  expect(waits - sync.mock.calls.length).toBe(32 - 4)
})

test('native terrain measurements carry a separate mode and reject a renderer fallback', async () => {
  const options = { ...settings, webgpu: true, nativeTerrain: true, batch: 8 }
  const result = await measure(torbogen(), options)
  expect(result).toMatchObject({ engine: 'webgpu', nativeTerrain: true, batchTerrain: false })
  done.mockClear()
  native.mockReturnValueOnce(false)
  await expect(measure(torbogen(), options)).rejects.toThrow('Geländepfad ist nicht aktiv')
  expect(done).not.toHaveBeenCalled()
})

test('image checks hash every RGBA byte after warm-up and report even one changed alpha bit', async () => {
  const drawImage = vi.fn()
  const data = new Uint8ClampedArray([20, 40, 60, 255])
  const getImageData = vi.fn(() => ({ data }))
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ drawImage, getImageData }) }) })
  const options = { ...settings, webgpu: true, batch: 8 }
  const reference = await checkPixels(torbogen(), { ...options, batchTerrain: false })
  expect(reference.batchTerrain).toBe(false)
  expect(drawImage).toHaveBeenCalledTimes(settings.frames)
  expect(reference.profiles[0]).not.toHaveProperty('samples')
  expect(comparePixels(reference.profiles, reference.profiles, settings.frames)).toEqual([[]])
  getImageData.mockReturnValueOnce({ data }).mockReturnValueOnce({ data: new Uint8ClampedArray([20, 40, 60, 254]) })
  const actual = await checkPixels(torbogen(), options)
  expect(actual.batchTerrain).toBe('pull')
  expect(comparePixels(reference.profiles, actual.profiles, settings.frames)).toEqual([[2]])
  expect(() => comparePixels(reference.profiles, [], settings.frames)).toThrow()
  expect(() => comparePixels(reference.profiles, actual.profiles, settings.frames + 1)).toThrow()
  expect(() => comparePixels(reference.profiles, [{ ...actual.profiles[0], width: 2 }], settings.frames)).toThrow()
})
