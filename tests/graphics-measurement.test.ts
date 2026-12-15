import { expect, test, vi } from 'vitest'
import { readGraphics } from '../src/render/graphics-quality'
import { Renderer } from '../src/render/renderer'

function fixture(webgpu: boolean) {
  const graphics = readGraphics({ quality: 'ultra' })
  const candidate = readGraphics({ quality: 'cinema' })
  const resize = vi.fn()
  const readPixels = vi.fn()
  const queue = { onSubmittedWorkDone: vi.fn(async () => {}) }
  const device = { queue }
  const target = { graphics, resize, gl: { getContext: () => ({ readPixels }) }, webGpuDevice: webgpu ? device : undefined }
  const draw = vi.fn()
  const measure = () => Renderer.prototype.measureFrames.call(target as unknown as Renderer, candidate, 4, draw, 3, 2)
  return { graphics, candidate, resize, readPixels, queue, target, draw, measure }
}

test.each([true, false])('measurement waits for the active backend after every warm-up and measured frame (WebGPU %s)', async webgpu => {
  const { measure, resize, draw, readPixels, queue, graphics, candidate } = fixture(webgpu)
  expect(await measure()).toBeGreaterThanOrEqual(0)
  expect(draw).toHaveBeenCalledTimes(5)
  expect(queue.onSubmittedWorkDone).toHaveBeenCalledTimes(webgpu ? 5 : 0)
  expect(readPixels).toHaveBeenCalledTimes(webgpu ? 0 : 5)
  expect(resize.mock.calls).toEqual([[candidate, 4], [graphics, 4]])
})

test('losing the measured device aborts the run and restores the original graphics settings', async () => {
  const { target, measure, queue, resize, graphics, draw } = fixture(true)
  queue.onSubmittedWorkDone.mockImplementationOnce(async () => { target.webGpuDevice = undefined })
  await expect(measure()).rejects.toThrow('WebGPU-Messung unterbrochen')
  expect(draw).toHaveBeenCalledOnce()
  expect(resize).toHaveBeenLastCalledWith(graphics, 4)
})
