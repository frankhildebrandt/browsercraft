import {
  AgXToneMapping, Color, HalfFloatType, LinearSRGBColorSpace, PerspectiveCamera, RenderTarget, Scene, SRGBColorSpace, Vector3,
  WebGPUCoordinateSystem,
} from 'three'
import type { WebGPURenderer } from 'three/webgpu'
import { expect, test, vi } from 'vitest'
import { readGraphics, type GraphicsSettings } from '../src/render/graphics-quality'
import { WebGpuPost } from '../src/render/webgpu/post'

function setup(graphics: Partial<GraphicsSettings>) {
  const scene = new Scene(), camera = new PerspectiveCamera()
  camera.coordinateSystem = WebGPUCoordinateSystem
  camera.updateProjectionMatrix()
  const frame = {
    sun: { direction: new Vector3(0, 1, -1), color: new Color(), strength: .8 },
    mist: .2, time: 2, wetness: 0, lens: { rain: 0, frost: 0, underwater: 0 }, shadow: null,
  }
  const previous = new RenderTarget(), worldDraw = vi.fn()
  let current: RenderTarget | null = previous
  let callback: typeof worldDraw | null = worldDraw
  const info = { render: { drawCalls: 0, triangles: 0 } }
  const render = vi.fn(() => {
    info.render.drawCalls++
    info.render.triangles += 8
    return { target: current, callback, projection: camera.projectionMatrix.clone() }
  })
  const renderer = {
    render, info, outputColorSpace: SRGBColorSpace,
    getRenderTarget: () => current,
    getActiveCubeFace: () => 4,
    getActiveMipmapLevel: () => 1,
    setRenderTarget: vi.fn((target: RenderTarget | null) => { current = target }),
    getRenderObjectFunction: () => callback,
    setRenderObjectFunction: (fn: typeof callback) => { callback = fn },
    getClearAlpha: () => 1, getClearColor: vi.fn(), setClearColor: vi.fn(), clear: vi.fn(),
  } as unknown as WebGPURenderer
  const post = new WebGpuPost()
  post.configure(renderer, readGraphics(graphics), 320, 180)
  const draw = (equipment?: () => void) => post.render(renderer, scene, camera, frame, equipment)
  return { post, renderer, previous, worldDraw, camera, render, draw }
}

test('neutral profiles set the direct tone curve and EV without allocating intermediate targets', () => {
  const { post, draw, render, previous, renderer } = setup({ imageLook: 'natural', exposure: -1 })
  const equipment = vi.fn()
  expect(draw(equipment)).toBe(0)
  expect(render).toHaveBeenCalledOnce()
  expect(equipment).toHaveBeenCalledOnce()
  expect(render.mock.results[0].value.target).toBe(previous)
  expect(renderer.toneMapping).toBe(AgXToneMapping)
  expect(renderer.toneMappingExposure).toBe(.5)
  expect(post.ran).toEqual([])
  post.dispose()
})

test('the equipment layer keeps scene depth intact, and post passes preserve world counts and callbacks', () => {
  const { post, renderer, previous, worldDraw, render, draw } = setup({ antialiasing: 'msaa8', bloom: 'strong', filmLook: 'analog' })
  const hand = vi.fn(() => renderer.getRenderTarget())
  draw(hand)
  const world = render.mock.results[0].value.target
  expect(world).toMatchObject({ width: 320, height: 180, samples: 4 })
  const hdr = { type: HalfFloatType, colorSpace: LinearSRGBColorSpace }
  expect(world.texture).toMatchObject(hdr)
  expect(world.depthTexture).toBeTruthy()
  expect(hand.mock.results[0].value).not.toBe(world)
  expect(hand.mock.results[0].value.texture).toMatchObject(hdr)
  expect(render.mock.results.at(-1)?.value).toMatchObject({ target: null, callback: null })
  expect(renderer.info.render).toEqual({ drawCalls: 1, triangles: 8 })
  expect(renderer.getRenderTarget()).toBe(previous)
  expect(renderer.getRenderObjectFunction()).toBe(worldDraw)
  expect(post.ran).toContain('bloom')
  const dispose = vi.spyOn(world, 'dispose')
  post.configure(renderer, readGraphics({}), 640, 360)
  expect(dispose).toHaveBeenCalledOnce()
  expect(post.antialiasing).toBe(false)
  expect(post.ran).toEqual([])
  post.dispose()
})

test('temporal jitter is removed and renderer state restored even when a fullscreen pass throws', () => {
  const { post, renderer, previous, worldDraw, camera, render, draw } = setup({ quality: 'insane', imageLook: 'natural' })
  const original = camera.projectionMatrix.clone()
  const world = render.getMockImplementation()!
  render.mockImplementationOnce(world).mockImplementationOnce(() => { throw new Error('pass') })
  expect(() => draw()).toThrow('pass')
  expect(render.mock.results[0].value.projection).not.toEqual(original)
  expect(camera.projectionMatrix).toEqual(original)
  expect(renderer.getRenderTarget()).toBe(previous)
  expect(renderer.getRenderObjectFunction()).toBe(worldDraw)
  expect(renderer.setRenderTarget).toHaveBeenLastCalledWith(previous, 4, 1)
  expect(renderer.outputColorSpace).toBe(SRGBColorSpace)
  expect(renderer.toneMapping).toBe(AgXToneMapping)
  post.dispose()
})
