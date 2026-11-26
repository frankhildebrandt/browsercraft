import { expect, test } from 'vitest'
import { effectSettings, gradeRanges, resolveEffects, usesPostPipeline } from '../src/render/graphics-effects'
import {
  activeWeather, isGraphicsSetting, lightSetup, photoGraphics, readGraphics, renderPixelRatio, renderScaleSteps, renderSize,
  shadowResolutionSteps, shadowSetup,
} from '../src/render/graphics-quality'
import { antialiasingAuto } from '../src/render/graphics-effects'
import { LIGHT_CAPACITY, supportedPointLights } from '../src/render/local-lights'

test('every effect follows the profile and stays off outside the cinema profile', () => {
  for (const quality of ['reduced', 'normal', 'ultra'] as const) {
    const effects = resolveEffects(readGraphics({ quality }))
    expect(effects).toMatchObject({
      bloom: 'off', ambientOcclusion: 'off', contactShadows: 'off', lightShafts: 'off', autoExposure: 'off',
      depthOfField: 'off', vignette: 'off', filmGrain: 'off', chromaticAberration: 'off', sharpening: 'off',
      environmentLighting: 'off', screenReflections: 'off', parallax: 'off', volumetricLight: 'off', indirectLight: 'off',
      heatHaze: 'off', nightVision: 'off', motionBlur: 'off', lensFlare: 'off', lensWeather: 'off', filmLook: 'off',
    })
    expect(activeWeather(readGraphics({ quality }))).toBe('normal')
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

test('render scales run from a quarter up in a fixed order that starts with the profile', () => {
  expect(renderScaleSteps).toEqual(['auto', '25', '50', '75', '100', '125', '150', '200', '300', '400'])
  expect(shadowResolutionSteps).toEqual(['auto', 'off', '1024', '2048', '4096', '8192'])
  expect(renderPixelRatio(readGraphics({ renderScale: '25' }), 1600, 900, 2)).toBe(.5)
  expect(renderSize(readGraphics({ renderScale: '25' }), 1600, 900, 2)).toEqual([800, 450])
  expect(renderSize(readGraphics({ quality: 'normal' }), 1600, 900, 1)).toEqual([1600, 900])
})

test('render scale multiplies the native pixel ratio and respects the pixel budget', () => {
  expect(renderPixelRatio(readGraphics({ quality: 'normal' }), 1600, 900, 1)).toBe(1)
  expect(renderPixelRatio(readGraphics({ quality: 'normal' }), 1600, 900, 2)).toBe(1)
  expect(renderPixelRatio(readGraphics({ quality: 'ultra' }), 1600, 900, 1)).toBe(1.4)
  expect(renderPixelRatio(readGraphics({ quality: 'cinema' }), 1920, 1080, 1)).toBe(2)
  expect(renderPixelRatio(readGraphics({ quality: 'normal', renderScale: '50' }), 1600, 900, 2)).toBe(1)
  expect(renderPixelRatio(readGraphics({ quality: 'reduced', renderScale: '200' }), 1920, 1080, 1)).toBe(2)
  expect(renderPixelRatio(readGraphics({ renderScale: '200' }), 3840, 2160, 2)).toBeCloseTo(8192 / 3840)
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

test('the insane profile pushes every effect to its strongest level', () => {
  const settings = readGraphics({ quality: 'insane' })
  const effects = resolveEffects(settings)
  for (const [key, value] of Object.entries(effects)) expect.soft(value, key).not.toBe('off')
  expect(effects).toMatchObject({ ambientOcclusion: 'ultra', motionBlur: 'cinematic', bloom: 'strong' })
  expect(antialiasingAuto(settings)).toBe('taa')
  expect(activeWeather(settings)).toBe('extreme')
  expect(activeWeather(readGraphics({ quality: 'cinema' }))).toBe('ultra')
  expect(activeWeather(readGraphics({ quality: 'insane', weatherQuality: 'high' }))).toBe('high')
  expect(renderPixelRatio(settings, 1920, 1080, 1)).toBe(3)
  expect(shadowSetup(settings).size).toBe(8192)
})

test('film looks, white balance and huge render scales are read from storage', () => {
  const settings = readGraphics({ filmLook: 'tealOrange', whiteBalance: -4, renderScale: '400', antialiasing: 'taa' })
  expect(settings).toMatchObject({ filmLook: 'tealOrange', whiteBalance: gradeRanges.whiteBalance.min, renderScale: '400' })
  expect(usesPostPipeline(settings)).toBe(true)
  expect(usesPostPipeline(readGraphics({ whiteBalance: .3 }))).toBe(true)
  expect(renderPixelRatio(settings, 3840, 2160, 1)).toBeCloseTo(8192 / 3840)
})

test('a photo renders the insane profile at a multiple of the screen resolution', () => {
  const photo = photoGraphics(readGraphics({ quality: 'normal', bloom: 'off', photoScale: '3' }))
  expect(photo).toMatchObject({ quality: 'insane', renderScale: '300', bloom: 'off' })
  expect(photoGraphics(readGraphics({})).renderScale).toBe('200')
})

test('lit light sources and the light spread follow the profile and keep the classic profiles unchanged', () => {
  expect(lightSetup(readGraphics({ quality: 'reduced' }))).toEqual({ count: 4, field: { width: 64, height: 64, outdoors: false } })
  expect(lightSetup(readGraphics({ quality: 'normal' }))).toEqual({ count: 8, field: { width: 64, height: 64, outdoors: false } })
  expect(lightSetup(readGraphics({ quality: 'ultra' })).count).toBe(8)
  expect(lightSetup(readGraphics({ quality: 'cinema' }))).toEqual({ count: 64, field: { width: 128, height: 64, outdoors: true } })
  expect(lightSetup(readGraphics({ quality: 'insane' }))).toEqual({ count: 128, field: { width: 192, height: 64, outdoors: true } })
  expect(lightSetup(readGraphics({ quality: 'normal', lightSources: '32', lightSpread: 'near' })))
    .toEqual({ count: 32, field: { width: 64, height: 64, outdoors: true } })
  expect(lightSetup(readGraphics({ quality: 'normal', lightSources: '128' })).count).toBe(128)
  expect(readGraphics({ lightSources: '7', lightSpread: 'everywhere' })).toMatchObject({ lightSources: 'auto', lightSpread: 'auto' })
  expect(isGraphicsSetting('lightSources')).toBe(true)
})

test('the light budget stays within what the GPU can hold in fragment uniforms', () => {
  expect(supportedPointLights(1024)).toBeGreaterThanOrEqual(128)
  expect(supportedPointLights(512)).toBeLessThan(64)
  expect(supportedPointLights(512)).toBeGreaterThanOrEqual(16)
  expect(supportedPointLights(128)).toBe(4)
  expect(supportedPointLights(4096)).toBe(LIGHT_CAPACITY)
})
