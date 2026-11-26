import { expect, test } from 'vitest'
import { resolveEffects } from '../src/render/graphics-effects'
import { readGraphics } from '../src/render/graphics-quality'
import { occlusionScale } from '../src/render/post/ambient-occlusion'
import { focusSamples } from '../src/render/post/depth-of-field'
import { msaaSamples, planStages } from '../src/render/post/post-stages'
import { halton } from '../src/render/post/temporal-aa'

const plan = (value: Parameters<typeof readGraphics>[0]) => planStages(readGraphics(value))

test('the cinema profile runs every pass in physical order: shading, scattering, lens, then display', () => {
  expect(plan({ quality: 'cinema' })).toEqual(['occlusion', 'shading', 'indirect', 'volumetric', 'shafts', 'heat', 'motion',
    'focus', 'bloom', 'flare', 'exposure', 'grade', 'lens', 'edges', 'present'])
})

test('temporal antialiasing resolves after the noisy screen-space lighting and before the lens', () => {
  expect(plan({ quality: 'insane' })).toEqual(['occlusion', 'shading', 'indirect', 'volumetric', 'shafts', 'temporal', 'heat',
    'motion', 'focus', 'bloom', 'flare', 'exposure', 'grade', 'lens', 'present'])
  expect(plan({ antialiasing: 'taa' })).toEqual(['temporal', 'grade', 'present'])
})

test('a single effect only adds its own pass around the mandatory grade and present', () => {
  expect(plan({ bloom: 'subtle' })).toEqual(['bloom', 'grade', 'present'])
  expect(plan({ contactShadows: 'on' })).toEqual(['shading', 'grade', 'present'])
  expect(plan({ saturation: 1.3 })).toEqual(['grade', 'present'])
})

test('MSAA happens in the scene target and needs no edge pass', () => {
  expect(plan({ antialiasing: 'msaa8', bloom: 'subtle' })).toEqual(['bloom', 'grade', 'present'])
  expect(msaaSamples(readGraphics({ antialiasing: 'msaa8' }), 4)).toBe(4)
  expect(msaaSamples(readGraphics({ antialiasing: 'msaa4' }), 8)).toBe(4)
  expect(msaaSamples(readGraphics({ quality: 'cinema' }), 8)).toBe(0)
  expect(plan({ antialiasing: 'fxaa', vignette: 'on' })).toContain('edges')
})

test('material effects alone stay out of the post plan', () => {
  const settings = readGraphics({ environmentLighting: 'on', parallax: 'on' })
  expect(resolveEffects(settings)).toMatchObject({ environmentLighting: 'on', parallax: 'on' })
  expect(planStages(settings)).toEqual(['grade', 'present'])
})

test('the temporal jitter walks a low-discrepancy pattern inside the pixel', () => {
  expect([1, 2, 3, 4].map(index => halton(index, 2))).toEqual([.5, .25, .75, .125])
  expect(halton(1, 3)).toBeCloseTo(1 / 3)
  expect(halton(2, 3)).toBeCloseTo(2 / 3)
})

test('soft screen effects work no finer than one sample per CSS pixel on dense buffers', () => {
  expect(occlusionScale('high', 1)).toBe(1)
  expect(occlusionScale('high', 2)).toBe(.5)
  expect(occlusionScale('ultra', 3)).toBeCloseTo(1 / 3)
  expect(occlusionScale('medium', 2)).toBe(.25)
  expect(focusSamples(1)).toBe(32)
  expect(focusSamples(1.4)).toBe(16)
  expect(focusSamples(2)).toBe(12)
})
