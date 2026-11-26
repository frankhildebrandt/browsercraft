import { expect, test } from 'vitest'
import { effectSettings, gradeRanges, resolveEffects, usesPostPipeline } from '../src/render/graphics-effects'
import { isGraphicsSetting, readGraphics, renderPixelRatio, shadowSetup } from '../src/render/graphics-quality'

test('every effect follows the profile and stays off outside the cinema profile', () => {
  for (const quality of ['reduced', 'normal', 'ultra'] as const) {
    const effects = resolveEffects(readGraphics({ quality }))
    expect(effects).toMatchObject({
      bloom: 'off', ambientOcclusion: 'off', contactShadows: 'off', lightShafts: 'off', autoExposure: 'off',
      depthOfField: 'off', vignette: 'off', filmGrain: 'off', chromaticAberration: 'off', sharpening: 'off',
      environmentLighting: 'off', screenReflections: 'off', parallax: 'off',
    })
    expect(usesPostPipeline(readGraphics({ quality }))).toBe(false)
  }
})

test('the cinema profile turns every effect on and needs the post pipeline', () => {
  const settings = readGraphics({ quality: 'cinema' })
  const effects = resolveEffects(settings)
  for (const [key, value] of Object.entries(effects)) {
    expect.soft(value, key).not.toBe('off')
  }
  expect(usesPostPipeline(settings)).toBe(true)
})

test('a manual choice overrides the profile in both directions', () => {
  expect(resolveEffects(readGraphics({ quality: 'normal', bloom: 'strong' })).bloom).toBe('strong')
  expect(resolveEffects(readGraphics({ quality: 'cinema', bloom: 'off' })).bloom).toBe('off')
  expect(usesPostPipeline(readGraphics({ quality: 'normal', ambientOcclusion: 'high' }))).toBe(true)
})

test('color grading away from neutral and SMAA or MSAA need the post pipeline', () => {
  expect(usesPostPipeline(readGraphics({ saturation: 1.2 }))).toBe(true)
  expect(usesPostPipeline(readGraphics({ contrast: .9 }))).toBe(true)
  expect(usesPostPipeline(readGraphics({ antialiasing: 'smaa' }))).toBe(true)
  expect(usesPostPipeline(readGraphics({ antialiasing: 'msaa4' }))).toBe(true)
  expect(usesPostPipeline(readGraphics({ antialiasing: 'fxaa' }))).toBe(false)
  expect(usesPostPipeline(readGraphics({ exposure: 1 }))).toBe(false)
})

test('stored effect choices are validated against the catalog', () => {
  const settings = readGraphics({ bloom: 'blinding', ambientOcclusion: 'high', parallax: true, exposure: 9, saturation: 'x' })
  expect(settings.bloom).toBe('auto')
  expect(settings.ambientOcclusion).toBe('high')
  expect(settings.parallax).toBe('auto')
  expect(settings.exposure).toBe(gradeRanges.exposure.max)
  expect(settings.saturation).toBe(gradeRanges.saturation.neutral)
  for (const { options } of Object.values(effectSettings)) expect(Object.keys(options)).toContain('auto')
})

test('render scale multiplies the native pixel ratio and respects the pixel budget', () => {
  expect(renderPixelRatio(readGraphics({ quality: 'normal' }), 1600, 900, 1)).toBe(1)
  expect(renderPixelRatio(readGraphics({ quality: 'normal' }), 1600, 900, 2)).toBe(1)
  expect(renderPixelRatio(readGraphics({ quality: 'ultra' }), 1600, 900, 1)).toBe(1.4)
  expect(renderPixelRatio(readGraphics({ quality: 'cinema' }), 1920, 1080, 1)).toBe(2)
  expect(renderPixelRatio(readGraphics({ quality: 'normal', renderScale: '50' }), 1600, 900, 2)).toBe(1)
  expect(renderPixelRatio(readGraphics({ quality: 'reduced', renderScale: '200' }), 1920, 1080, 1)).toBe(2)
  expect(renderPixelRatio(readGraphics({ renderScale: '200' }), 3840, 2160, 2)).toBeCloseTo(4096 / 3840)
})

test('shadow resolution follows the profile and softness keeps its size in the world', () => {
  expect(shadowSetup(readGraphics({ quality: 'reduced' }))).toEqual({ size: 0, radius: 0 })
  expect(shadowSetup(readGraphics({ quality: 'normal' }))).toEqual({ size: 1536, radius: 2 })
  expect(shadowSetup(readGraphics({ quality: 'cinema' }))).toEqual({ size: 4096, radius: 2 * 4096 / 1536 })
  expect(shadowSetup(readGraphics({ quality: 'normal', shadowResolution: '8192', shadowSoftness: 'sharp' })).size).toBe(8192)
  expect(shadowSetup(readGraphics({ quality: 'normal', shadowSoftness: 'wide' })).radius).toBeGreaterThan(2)
  expect(shadowSetup(readGraphics({ quality: 'reduced', shadowResolution: '2048' })).size).toBe(2048)
})

test('every graphics preference, new effects included, reconfigures the renderer', () => {
  for (const key of ['quality', 'renderScale', 'shadowResolution', 'bloom', 'parallax', 'exposure', 'contrast']) {
    expect(isGraphicsSetting(key), key).toBe(true)
  }
  expect(isGraphicsSetting('volume')).toBe(false)
  expect(isGraphicsSetting('distance')).toBe(false)
})
