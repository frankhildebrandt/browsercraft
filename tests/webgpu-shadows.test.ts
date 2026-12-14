import { expect, test, vi } from 'vitest'
import {
  LessEqualCompare, MeshLambertMaterial, PerspectiveCamera, RenderTarget, Scene, Texture, Vector3,
  WebGLCoordinateSystem, WebGPUCoordinateSystem,
} from 'three'
import { DirectionalShadows } from 'slop3.js/three/directional-shadows'
import { SkyLighting } from '../src/render/sun'

function setup() {
  const lighting = new SkyLighting()
  lighting.configure(true, 55, 512)
  const eye = new PerspectiveCamera()
  eye.position.set(6, 45, 12)
  lighting.update(eye, new Vector3(1, 1, 0).normalize(), 1, 0, 0, 0)
  const shadows = new DirectionalShadows(lighting.sun)
  const scene = new Scene()
  const previous = new RenderTarget()
  let current: RenderTarget | null = previous
  const renderer = {
    getRenderTarget: () => current,
    getActiveCubeFace: () => 0,
    getActiveMipmapLevel: () => 0,
    getRenderObjectFunction: () => null,
    setRenderObjectFunction: vi.fn(),
    renderObject: vi.fn(),
    setRenderTarget: (target: RenderTarget | null) => { current = target },
    render: vi.fn(() => current),
  }
  return { lighting, shadows, scene, renderer, previous }
}

test('the depth pass shares the sun framing while keeping the WebGL projection and target intact', () => {
  const { lighting, shadows, scene, renderer, previous } = setup()
  const original = lighting.sun.shadow.camera
  expect(shadows.render(renderer, scene, true)).toBe(true)
  expect(renderer.render).toHaveBeenCalledWith(scene, shadows.camera)
  expect(renderer.getRenderTarget()).toBe(previous)
  expect(shadows.camera.position.equals(original.position)).toBe(true)
  expect(shadows.camera.coordinateSystem).toBe(WebGPUCoordinateSystem)
  expect(original.coordinateSystem).toBe(WebGLCoordinateSystem)
  expect(lighting.sun.shadow.map).toBeNull()
  expect(shadows.camera.left).toBe(-55)
  const map = renderer.render.mock.results[0].value
  expect(map?.depthTexture?.compareFunction).toBe(LessEqualCompare)
  expect(map?.width).toBe(512)
  shadows.dispose()
})

test('only due, resized and re-enabled maps redraw, including a switch back to the same size', () => {
  const { lighting, shadows, scene, renderer } = setup()
  const draw = (due = false) => shadows.render(renderer, scene, due)
  expect(draw()).toBe(true)
  expect(draw()).toBe(false)
  expect(draw(true)).toBe(true)
  lighting.configure(true, 80, 1024)
  expect(draw()).toBe(true)
  expect(shadows.camera.left).toBe(-80)
  lighting.configure(false, 80, 1024)
  expect(draw(true)).toBe(false)
  lighting.configure(true, 80, 1024)
  expect(draw()).toBe(true)
  expect(renderer.render).toHaveBeenCalledTimes(4)
  shadows.dispose()
})

test('the shadow pass restores the previous target even when a caster fails', () => {
  const { shadows, scene, renderer, previous } = setup()
  renderer.render.mockImplementation(() => { throw new Error('caster') })
  expect(() => shadows.render(renderer, scene, true)).toThrow('caster')
  expect(renderer.getRenderTarget()).toBe(previous)
  shadows.dispose()
})

test('atlas cutouts keep their original alpha test and share no shader with opaque casters', () => {
  const { shadows } = setup()
  const source = new MeshLambertMaterial({ map: new Texture(), alphaTest: .5 })
  const cutout = shadows.caster(source)
  expect(cutout.map).toBe(source.map)
  expect(cutout.alphaTest).toBe(.5)
  expect(cutout.colorWrite).toBe(false)
  expect(shadows.caster(source)).toBe(cutout)
  expect(shadows.caster(new MeshLambertMaterial())).not.toBe(cutout)
  const dispose = vi.spyOn(cutout, 'dispose')
  shadows.dispose()
  expect(dispose).toHaveBeenCalledOnce()
})

test('a cutout configures its shadow bindings once before its first draw', () => {
  const prepare = vi.fn()
  const shadows = new DirectionalShadows(new SkyLighting().sun, prepare)
  const land = new MeshLambertMaterial({ map: new Texture(), alphaTest: .5 })
  const simple = new MeshLambertMaterial()
  shadows.caster(simple)
  const cutout = shadows.caster(land)
  expect(shadows.caster(land)).toBe(cutout)
  expect(prepare).toHaveBeenCalledExactlyOnceWith(cutout, land)
  const model = land.clone()
  const other = shadows.caster(model)
  expect(other).not.toBe(cutout)
  expect(prepare).toHaveBeenLastCalledWith(other, model)
  shadows.dispose()
})
