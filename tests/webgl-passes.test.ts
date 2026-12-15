import { anamorphicStreakGlsl } from 'slop3.js/webgl/anamorphic-streak'
import { heatColumnGlsl, heatHazeGlsl } from 'slop3.js/webgl/heat-haze'
import { flareBrightGlsl, lensGhostsGlsl } from 'slop3.js/webgl/lens-ghosts'
import { lightShaftsGlsl, shaftMaskGlsl } from 'slop3.js/webgl/light-shafts'
import { Texture, WebGLRenderTarget, type WebGLRenderer } from 'three'
import { expect, onTestFinished, test, vi } from 'vitest'
import { FrameView } from '../src/render/post/frame-view'
import { HeatHaze } from '../src/render/post/heat-haze'
import { LensFlare } from '../src/render/post/lens-flare'
import { LightShafts } from '../src/render/post/light-shafts'
import { ScreenPainter } from '../src/render/post/screen-pass'

/** Inspect the textures at draw time because the blur passes reuse the same uniforms. */
function capture() {
  const view = new FrameView()
  const input = new Texture()
  const output = new WebGLRenderTarget(480, 270)
  const gl = {} as WebGLRenderer
  onTestFinished(() => {
    vi.restoreAllMocks()
    input.dispose()
    output.dispose()
  })
  const draws: { source: string, input: Texture, output: Texture | undefined }[] = []
  vi.spyOn(ScreenPainter.prototype, 'draw').mockImplementation((_, material, target) => {
    const { tColor, tBright, tInput } = material.uniforms
    draws.push({ source: material.fragmentShader, input: (tColor ?? tBright ?? tInput).value, output: target?.texture })
  })
  return { view, input, output, gl, draws }
}

test('shaft blur reads the masked sky, then reuses the mask target for its shorter pass', () => {
  const { gl, input, output, view, draws } = capture()
  const shafts = new LightShafts(view)
  shafts.setSize(output.width, output.height)
  shafts.render(gl, input, output)
  const [mask, wide, narrow, composite] = draws
  expect(mask.source).toContain(shaftMaskGlsl)
  expect(mask.input).toBe(input)
  expect(wide.source).toContain(lightShaftsGlsl)
  expect(wide.input).toBe(mask.output)
  expect(narrow.input).toBe(wide.output)
  expect(narrow.output).toBe(mask.output)
  expect(composite.output).toBe(output.texture)
  shafts.dispose()
})

test('ghosts and streaks share the bright pass and never sample their own output', () => {
  const { gl, input, output, view, draws } = capture()
  const flare = new LensFlare(view)
  flare.setSize(output.width, output.height)
  flare.render(gl, input, output)
  const [bright, ghosts, narrow, wide, composite] = draws
  expect(bright.source).toContain(flareBrightGlsl)
  expect(bright.input).toBe(input)
  expect(ghosts.source).toContain(lensGhostsGlsl)
  expect(ghosts.input).toBe(bright.output)
  expect(narrow.source).toContain(anamorphicStreakGlsl)
  expect(narrow.input).toBe(bright.output)
  expect(wide.input).toBe(narrow.output)
  expect(composite.output).toBe(output.texture)
  for (const draw of draws) expect(draw.input).not.toBe(draw.output)
  flare.dispose()
})

test('heat haze uses one pass with the current depth texture, time and aspect', () => {
  const { gl, input, output, view, draws } = capture()
  const heat = new HeatHaze(view)
  heat.render(gl, input, output, 4.25)
  expect(draws).toHaveLength(1)
  expect(draws[0].input).toBe(input)
  expect(draws[0].output).toBe(output.texture)
  expect(draws[0].source).toContain(heatColumnGlsl)
  expect(draws[0].source).toContain(heatHazeGlsl)
  const material = vi.mocked(ScreenPainter.prototype.draw).mock.calls[0][1]
  expect(material.uniforms.tDepth).toBe(view.uniforms.tDepth)
  expect(material.uniforms.time.value).toBe(4.25)
  expect(material.uniforms.aspect.value).toBe(480 / 270)
  heat.dispose()
})
