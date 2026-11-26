import { expect, test } from 'vitest'
import { resolveEffects } from '../src/render/graphics-effects'
import { readGraphics } from '../src/render/graphics-quality'
import { msaaSamples, planStages } from '../src/render/post/post-stages'

const plan = (value: Parameters<typeof readGraphics>[0]) => planStages(readGraphics(value))

test('the cinema profile runs every pass in physical order: shading, scattering, lens, then display', () => {
  expect(plan({ quality: 'cinema' })).toEqual(
    ['occlusion', 'shading', 'shafts', 'focus', 'bloom', 'exposure', 'grade', 'edges', 'present'])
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
