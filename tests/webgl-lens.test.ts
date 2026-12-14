import { adaptationGlsl, meteringGlsl } from 'slop3.js/webgl/auto-exposure'
import { autofocusGlsl, viewDepthGlsl } from 'slop3.js/webgl/autofocus'
import { circleOfConfusionGlsl, depthOfFieldGlsl } from 'slop3.js/webgl/depth-of-field'
import { expect, test } from 'vitest'
import { AutoExposure } from '../src/render/post/auto-exposure'
import { DepthOfField } from '../src/render/post/depth-of-field'
import { capturePost } from './post-capture'

test('focus tracks scene depth in alternating textures while pixel density controls the gather', () => {
  const { view, input, output, depth, gl, draws } = capturePost()
  const lens = new DepthOfField(view)
  lens.render(gl, 'cinematic', input, output, 1)
  lens.configure(2)
  lens.render(gl, 'subtle', input, output, 1.25)
  const [measure, wide, next, dense] = draws
  for (const pass of draws) {
    expect(pass.source.split(viewDepthGlsl)).toHaveLength(2)
    expect(pass.values.tDepth).toBe(depth)
  }
  expect(measure.values.elapsed).toBe(0)
  expect(measure.source).toContain(autofocusGlsl)
  expect(measure.source).toContain(adaptationGlsl)
  expect(next.values.tPrevious).toBe(measure.output)
  expect(next.output).not.toBe(measure.output)
  expect(next.values.elapsed).toBe(.25)
  expect(wide.source).toContain(circleOfConfusionGlsl)
  expect(wide.source).toContain(depthOfFieldGlsl)
  expect(wide.values.tFocus).toBe(measure.output)
  expect(dense.values.tFocus).toBe(next.output)
  expect(wide.values.maxRadius).toBe(3)
  expect(dense.values.maxRadius).toBe(1.25)
  expect([wide, dense].map(pass => pass.defines.S3_FOCUS_SAMPLES)).toEqual([32, 12])
  lens.dispose()
})

test('log luminance uses mipmaps and the exposure history resets after a clock jump', () => {
  const { input, gl, draws } = capturePost()
  const exposure = new AutoExposure()
  for (const time of [0, .125, 1]) exposure.update(gl, input, time)
  const [meter, first, , second, , resumed] = draws
  expect(meter.values.tColor).toBe(input)
  expect(meter.source).toContain(meteringGlsl)
  expect(meter.output?.generateMipmaps).toBe(true)
  expect(first.source).toContain(meteringGlsl)
  expect(first.source).toContain(adaptationGlsl)
  expect(first.values.tLuminance).toBe(meter.output)
  expect(second.values.tPrevious).toBe(first.output)
  expect(resumed.values.tPrevious).toBe(second.output)
  expect(resumed.output).toBe(exposure.texture)
  expect([first, second, resumed].map(pass => pass.values.elapsed)).toEqual([0, .125, 0])
  exposure.dispose()
})
