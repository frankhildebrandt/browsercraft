import {
  HalfFloatType, LinearSRGBColorSpace, Mesh, Object3D, PerspectiveCamera, PlaneGeometry, RenderTarget, Scene, Vector3,
  WebGPUCoordinateSystem,
} from 'three'
import type { WebGPURenderer } from 'three/webgpu'
import { vec3 } from 'three/tsl'
import { expect, test, vi } from 'vitest'
import {
  OVERLAY_LAYER, reflectionSize, UNMIRRORED_LAYER, WATER_LAYER, WATER_PLANE, WaterReflection,
} from '../src/render/reflection'
import { WebGpuReflection } from '../src/render/webgpu/reflection'

test('a collapsed canvas still has a valid water target at fractional render scale', () => {
  expect(reflectionSize(640, 480, 0)).toEqual([1, 1])
  expect(reflectionSize(0, 0, 768)).toEqual([1, 1])
  expect(reflectionSize(640, 0, 768)).toEqual([320, 1])
  expect(reflectionSize(0, 480, 768)).toEqual([1, 240])
})

function coast() {
  const water = new WaterReflection()
  const reflection = new WebGpuReflection(water)
  reflection.resize(true, 1920, 1080, 768)
  const camera = new PerspectiveCamera(65, 16 / 9, .1, 400)
  camera.position.set(0, WATER_PLANE + 10, 0)
  camera.lookAt(0, WATER_PLANE, -20)
  for (const layer of [WATER_LAYER, OVERLAY_LAYER, UNMIRRORED_LAYER]) camera.layers.enable(layer)
  camera.updateMatrixWorld()
  const sky = new Object3D()
  sky.position.set(1, 2, 3)
  const sea = new Mesh(new PlaneGeometry(100, 100).rotateX(-Math.PI / 2))
  sea.position.y = WATER_PLANE
  sea.layers.set(WATER_LAYER)
  const scene = new Scene()
  scene.add(sea, sky)
  scene.updateMatrixWorld()
  water.add(sea)
  const previous = new RenderTarget()
  let target = previous
  const info = { render: { drawCalls: 8, triangles: 200 } }
  const render = vi.fn((_scene: Scene, mirror: PerspectiveCamera) => {
    info.render.drawCalls += 3
    info.render.triangles += 40
    return { mirror, target, center: sky.position.clone() }
  })
  const getRenderTarget = () => target
  const setRenderTarget = (next: RenderTarget) => { target = next }
  const renderer = { info, render, getRenderTarget, setRenderTarget } as unknown as WebGPURenderer
  const capture = (now: number, canRefresh = true, enabled = true) =>
    reflection.capture(renderer, scene, camera, sky, now, canRefresh, enabled)
  return { reflection, camera, sky, sea, previous, getRenderTarget, render, capture }
}

test('the WebGPU mirror clips below sea level and leaves the source camera and render state intact', () => {
  const { reflection, camera, sky, previous, getRenderTarget, render, capture } = coast()
  const original = camera.projectionMatrix.clone()
  expect(reflection.sample(vec3(.2, .5, .8), vec3(0)).isNode).toBe(true)
  expect(capture(1)).toBe(true)
  const { mirror, target, center } = render.mock.results[0].value
  expect(mirror.coordinateSystem).toBe(WebGPUCoordinateSystem)
  expect(mirror.layers.mask).toBe(1)
  expect(mirror.position.y).toBeCloseTo(WATER_PLANE - 10)
  expect(center).toEqual(mirror.position)
  const shore = new Vector3(3, WATER_PLANE, -20)
  expect(shore.clone().project(mirror).x).toBeCloseTo(-shore.clone().project(camera).x)
  expect(shore.clone().project(mirror).y).toBeCloseTo(shore.clone().project(camera).y)
  expect(new Vector3(0, WATER_PLANE - .1, -20).project(mirror).z).toBeLessThan(0)
  expect(new Vector3(0, WATER_PLANE + .1, -20).project(mirror).z).toBeGreaterThan(0)
  expect(camera.projectionMatrix).toEqual(original)
  expect(camera.layers.isEnabled(WATER_LAYER)).toBe(true)
  expect(target).toMatchObject({ width: 768, height: 432 })
  expect(target.texture).toMatchObject({ type: HalfFloatType, colorSpace: LinearSRGBColorSpace })
  expect(sky.position).toEqual(new Vector3(1, 2, 3))
  expect(getRenderTarget()).toBe(previous)
  expect(reflection.drawn).toEqual({ calls: 3, triangles: 40 })
  const dispose = vi.spyOn(target, 'dispose')
  reflection.dispose()
  expect(dispose).toHaveBeenCalledOnce()
})

test('one mirror serves all water, skips shadow frames and refreshes when visibility returns', () => {
  const { reflection, camera, sea, capture, render } = coast()
  expect(capture(1)).toBe(true)
  expect(capture(1.08)).toBe(false)
  camera.position.x += 1
  camera.updateMatrixWorld()
  expect(capture(1.10, false)).toBe(false)
  expect(capture(1.12)).toBe(true)
  expect(capture(1.4, false)).toBe(true)
  expect(capture(1.45, true, false)).toBe(false)
  expect(capture(1.46)).toBe(true)
  sea.visible = false
  expect(capture(2)).toBe(false)
  sea.visible = true
  camera.position.y = WATER_PLANE - .1
  expect(capture(3)).toBe(false)
  camera.position.y = WATER_PLANE + 10
  reflection.resize(false, 1920, 1080)
  expect(capture(4)).toBe(false)
  expect(render).toHaveBeenCalledTimes(4)
  reflection.dispose()
})

test('a failed mirror draw restores the previous target and sky', () => {
  const { reflection, sky, previous, getRenderTarget, render, capture } = coast()
  render.mockImplementationOnce(() => { throw new Error('lost') })
  expect(() => capture(1)).toThrow('lost')
  expect(sky.position).toEqual(new Vector3(1, 2, 3))
  expect(getRenderTarget()).toBe(previous)
  expect(capture(1)).toBe(true)
  reflection.dispose()
})

test('the water shader gets a new texture binding even when the resized mirror stops drawing', () => {
  const { reflection, render, capture } = coast()
  expect(capture(1)).toBe(true)
  const { target } = render.mock.results[0].value
  const previous = target.texture.version
  const release = vi.fn()
  target.texture.addEventListener('dispose', release)
  reflection.resize(true, 1920, 1080)
  expect(release).not.toHaveBeenCalled()
  reflection.resize(false, 1920, 1080)
  expect(capture(2)).toBe(false)
  expect(release).toHaveBeenCalledTimes(1)
  expect(target.width).toBe(1)
  expect(target.texture.version).toBeGreaterThan(previous)
  reflection.resize(true, 1920, 1080)
  expect(capture(3)).toBe(true)
  expect(target.width).toBe(768)
  reflection.dispose()
})

test('looking up skips the pass even when the ocean bounding sphere surrounds the camera', () => {
  const { reflection, camera, capture, render } = coast()
  camera.lookAt(0, WATER_PLANE + 30, -1)
  camera.updateMatrixWorld()
  expect(capture(1)).toBe(false)
  expect(render).not.toHaveBeenCalled()
  reflection.dispose()
})
