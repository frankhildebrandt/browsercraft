import { motionBlurGlsl, shutterTravelGlsl } from 'slop3.js/webgl/motion-blur'
import { temporalResolveGlsl } from 'slop3.js/webgl/temporal-resolve'
import { reprojectionGlsl, viewDepthGlsl } from 'slop3.js/webgl/view-depth'
import { expect, test } from 'vitest'
import { MotionBlur } from '../src/render/post/motion-blur'
import { TemporalAntialiasing } from '../src/render/post/temporal-aa'
import { capturePost } from './post-capture'

test('temporal resolve swaps history, invalidates on resize and shares reprojection with camera blur', () => {
  const { view, input, output, depth, gl, draws } = capturePost()
  const aa = new TemporalAntialiasing(view)
  const blur = new MotionBlur(view)
  aa.setSize(480, 270)
  aa.render(gl, input)
  const resolved = aa.render(gl, input)
  view.elapsed = 1 / 60
  blur.render(gl, 'cinematic', resolved.texture, output)
  aa.setSize(320, 180)
  aa.render(gl, input)
  const [first, second, motion, resized] = draws
  for (const pass of draws) {
    expect(pass.source.split(viewDepthGlsl)).toHaveLength(2)
    expect(pass.source.split(reprojectionGlsl)).toHaveLength(2)
    expect(pass.values.tDepth).toBe(depth)
    expect(pass.values.previousViewProjection).toBe(view.uniforms.previousViewProjection.value)
  }
  expect(first.source).toContain(temporalResolveGlsl)
  expect(second.values.tHistory).toBe(first.output)
  expect(second.output).not.toBe(first.output)
  expect([first, second, resized].map(pass => pass.values.historyValid)).toEqual([0, 1, 0])
  expect(motion.source).toContain(shutterTravelGlsl)
  expect(motion.source).toContain(motionBlurGlsl)
  expect(motion.values.tColor).toBe(second.output)
  expect(motion.values.shutter).toBe(.5)
  aa.dispose()
  blur.dispose()
})
