import { CubeCamera, DataUtils, HemisphereLight, LightProbe, Mesh, Scene, Vector3, type WebGLRenderer } from 'three'
import { expect, test, vi } from 'vitest'
import { EnvironmentLighting } from '../src/render/environment-lighting'

test('the first sky capture and later asynchronous updates illuminate the same probe', async () => {
  const capture = vi.spyOn(CubeCamera.prototype, 'update').mockImplementation(() => {})
  const scene = new Scene()
  const lighting = new EnvironmentLighting(new Mesh(), scene)
  const ambient = new HemisphereLight()
  const position = new Vector3(2, 8, 3)
  let bright = 2
  const read = (_target: unknown, _x: number, _y: number, width: number, height: number, pixels: Uint16Array, face: number) => {
    expect(pixels.length).toBe(width * height * 4)
    pixels.fill(DataUtils.toHalfFloat(face === bright ? 1 : 0))
    return pixels
  }
  const renderer = {
    readRenderTargetPixels: vi.fn(read),
    readRenderTargetPixelsAsync: vi.fn(async (...args: Parameters<typeof read>) => read(...args)),
  }
  const gl = renderer as unknown as WebGLRenderer
  try {
    lighting.configure(true)
    const probe = scene.children.find(child => child instanceof LightProbe)!
    lighting.balance(ambient)
    expect(probe.visible).toBe(false)
    lighting.update(gl, position, 0)
    expect(probe.visible).toBe(false)
    lighting.balance(ambient)
    expect(probe.visible).toBe(true)
    expect(renderer.readRenderTargetPixels).toHaveBeenCalledTimes(6)
    const vertical = probe.sh.coefficients[1]
    expect(vertical.x).toBeGreaterThan(0)
    bright = 3
    lighting.update(gl, position, 1)
    await vi.waitFor(() => expect(vertical.x).toBeLessThan(0))
    expect(renderer.readRenderTargetPixelsAsync).toHaveBeenCalledTimes(6)
    lighting.configure(false)
    expect(scene.children).not.toContain(probe)
  } finally {
    capture.mockRestore()
    lighting.configure(false)
  }
})
