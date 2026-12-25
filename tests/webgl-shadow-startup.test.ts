import { expect, test, vi } from 'vitest'
import { PerspectiveCamera, Vector3, WebGLRenderTarget } from 'three'
import { Renderer } from '../src/render/renderer'
import { SkyLighting } from '../src/render/sun'

interface WebGlPass { drawWebGl(updateShadow: boolean, fogSun: number, mist: number, weather: object, submerged: boolean, exposure: number, animation: number): void }

const noon = new Vector3(.6, .8, 0)
const midnight = new Vector3(.6, -.8, 0)

function shadowingSky() {
  const lighting = new SkyLighting()
  lighting.configure(true, 55)
  return lighting
}

/** Ask for a redraw one 60 Hz frame after a held loading frame has used up the first one. */
function dueAfterHeldFrame(lighting: SkyLighting, sun: Vector3) {
  const camera = new PerspectiveCamera()
  lighting.update(camera, sun, 1, 0, 0, 0)
  return lighting.update(camera, sun, 1, 1 / 60, 0, 0)
}

/** Run the WebGL frame on a stand-in renderer and report whether it asked three.js to draw the shadow map. */
function drawsShadowMap(lighting: SkyLighting, updateShadow: boolean) {
  const shadowMap = { needsUpdate: false }
  const target = {
    lighting, renderTimes: {}, presented: true, camera: new PerspectiveCamera(),
    gl: { shadowMap, render: vi.fn() },
    environmentLighting: { update: vi.fn() },
    reflection: { capture: () => null, matrix: {} },
    water: { uniforms: { reflection: {}, useReflection: {}, reflectionMatrix: { value: { copy: vi.fn() } } } },
    post: { active: false, history: { suspend: vi.fn() }, endWorld: vi.fn(), finish: vi.fn() },
    imageAntialiasing: { active: false, apply: vi.fn() },
  }
  const pass = Renderer.prototype as unknown as WebGlPass
  pass.drawWebGl.call(target, updateShadow, 0, 0, {}, false, 1, 0)
  return shadowMap.needsUpdate
}

test.each([['noon', noon], ['midnight', midnight]])('the first visible frame at %s draws the shadow map a held loading frame skipped', (_, sun) => {
  const lighting = shadowingSky()
  const due = dueAfterHeldFrame(lighting, sun)
  expect(due).toBe(false)
  expect(drawsShadowMap(lighting, due)).toBe(true)
})

test('a frame without a due redraw keeps an existing shadow map', () => {
  const lighting = shadowingSky()
  const due = dueAfterHeldFrame(lighting, noon)
  lighting.sun.shadow.map = new WebGLRenderTarget(1, 1)
  expect(drawsShadowMap(lighting, due)).toBe(false)
})

test('disabled shadows never ask for a map', () => {
  const lighting = new SkyLighting()
  lighting.configure(false, 55)
  expect(drawsShadowMap(lighting, false)).toBe(false)
})
