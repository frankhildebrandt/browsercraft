import { expect, test, vi } from 'vitest'
import { Mesh, Object3D, PerspectiveCamera, PlaneGeometry, Scene, Texture, Vector3 } from 'three'
import type { WebGLRenderer } from 'three'
import { FrameStats } from 'slop3.js/render/pacing'
import { WATER_PLANE, WaterReflection } from '../src/render/reflection'
import { RenderStartup } from 'slop3.js/three/startup'

test('a single slow frame remains visible even when the FPS average is close to 60', () => {
  const stats = new FrameStats()
  expect(stats.frame(0)).toBe(false)
  for (let index = 1; index <= 56; index++) stats.frame(index * 16)
  expect(stats.frame(1000)).toBe(true)
  expect(stats.fps).toBe(57)
  expect(stats.longestMs).toBe(104)
  expect(stats.slowFrames).toBe(1)
  stats.reset()
  expect(stats.frame(5000)).toBe(false)
  for (let index = 1; index <= 60; index++) stats.frame(5000 + index * (1000 / 60))
  expect(stats.longestMs).toBe(17)
  expect(stats.slowFrames).toBe(0)
})

test('a mirror refresh skips shadow frames and reuses its previous texture when possible', () => {
  const reflection = new WaterReflection()
  reflection.resize(true, 640, 360)
  const camera = new PerspectiveCamera(65, 16 / 9, .1, 400)
  camera.position.set(0, WATER_PLANE + 20, 0)
  camera.lookAt(0, WATER_PLANE, -10)
  camera.updateMatrixWorld(true)
  const sea = new Mesh(new PlaneGeometry(100, 100).rotateX(-Math.PI / 2))
  sea.position.y = WATER_PLANE
  const scene = new Scene()
  scene.add(sea)
  scene.updateMatrixWorld(true)
  reflection.add(sea)
  const render = vi.fn()
  const renderer = { render, getRenderTarget: () => null, setRenderTarget: vi.fn(), clippingPlanes: [],
    info: { render: { calls: 0, triangles: 0 } } } as unknown as WebGLRenderer
  const sky = new Object3D()
  const texture = reflection.capture(renderer, scene, camera, sky, 1, true)?.texture
  expect(texture).toBeTruthy()
  expect(reflection.capture(renderer, scene, camera, sky, 1.08, true)).toEqual({ texture, refreshed: false })
  camera.position.add(new Vector3(1, 0, 0))
  camera.updateMatrixWorld(true)
  expect(reflection.capture(renderer, scene, camera, sky, 1.10, false)).toEqual({ texture, refreshed: false })
  expect(render).toHaveBeenCalledTimes(1)
  expect(reflection.capture(renderer, scene, camera, sky, 1.12, true)).toEqual({ texture, refreshed: true })
  expect(render).toHaveBeenCalledTimes(2)
  expect(reflection.capture(renderer, scene, camera, sky, 1.4, false)).toEqual({ texture, refreshed: true })
  expect(render).toHaveBeenCalledTimes(3)
  reflection.resize(false, 640, 360)
  sea.geometry.dispose()
})

test('startup stages asset work and waits for supported non-blocking shader completion', () => {
  const program = { program: {} }
  const programs: typeof program[] = []
  const status = vi.fn(() => false)
  const initTexture = vi.fn()
  const compile = vi.fn(() => { programs.push(program) })
  const renderer = {
    info: { programs }, initTexture, compile,
    extensions: { has: () => true }, getContext: () => ({ getProgramParameter: status }),
  } as unknown as WebGLRenderer
  const startup = new RenderStartup(renderer, new Scene(), new PerspectiveCamera())
  const texture = new Texture()
  const steps = [{ label: 'Atlas', texture }, { label: 'Himmel', object: new Object3D() }]
  expect(startup.advance('preview', steps)).toBe(false)
  expect(startup.stage).toBe('Atlas')
  expect(compile).not.toHaveBeenCalled()
  expect(startup.advance('preview', steps)).toBe(false)
  expect(startup.stage).toBe('Himmel')
  expect(startup.advance('preview', steps)).toBe(false)
  expect(startup.stage).toBe('Shader-Link')
  status.mockReturnValue(true)
  expect(startup.advance('preview', steps)).toBe(true)
  expect(startup.advance('game', steps)).toBe(false)
  expect(initTexture).toHaveBeenCalledTimes(1)
  startup.reset()
  expect(startup.advance('game', steps)).toBe(false)
  expect(initTexture).toHaveBeenCalledTimes(2)
})
