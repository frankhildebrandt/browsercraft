import { afterEach, expect, test, vi } from 'vitest'
import { applyPreset, graphicsPresets, matchPreset } from '../src/render/graphics-presets'
import { activeShader, detailResolution, highResolution, readGraphics, useAntialiasing } from '../src/render/graphics-quality'
import { readPreferences, writePreferences } from '../src/save/preferences'

afterEach(() => vi.unstubAllGlobals())

function storage(saved: object) {
  let json = JSON.stringify(saved)
  vi.stubGlobal('localStorage', {
    getItem: () => json,
    setItem: (_key: string, value: string) => { json = value },
  })
}

test('old graphics and volume preferences retain their look and mix', () => {
  storage({ quality: 'reduced', volume: .3, muted: true })
  const preferences = readPreferences()
  expect(activeShader(preferences)).toBe('classic')
  expect(preferences).toMatchObject({
    volume: .3, muted: true, rayTracing: false, textureQuality: 'high', textureFilter: 4, antialiasing: 'auto', imageLook: 'filmic',
    engine: 'webgl', weatherQuality: 'auto',
    audioLevels: { music: .35, ambient: 1, movement: 1, actions: 1, ui: 1 },
  })
})

test('the selected graphics and channel levels survive a reload', () => {
  storage({})
  const settings = {
    ...readPreferences(), quality: 'ultra', shader: 'classic', rayTracing: true, textureQuality: 'low', textureFilter: 16,
    engine: 'webgpu', antialiasing: 'off', imageLook: 'natural', weatherQuality: 'high',
    audioLevels: { music: .18, ambient: 0, movement: .3, actions: .5, ui: .75 },
  } as const
  writePreferences(settings)
  const loaded = readPreferences()
  expect(loaded).toEqual(settings)
  expect(activeShader(loaded)).toBe('classic')
  expect(useAntialiasing(loaded)).toBe(false)
})

test('automatic antialiasing reserves FXAA for Ultra and manual FXAA is independent of quality', () => {
  expect(useAntialiasing(readGraphics({ quality: 'normal' }))).toBe(false)
  expect(useAntialiasing(readGraphics({ quality: 'ultra' }))).toBe(true)
  expect(useAntialiasing(readGraphics({ quality: 'reduced', antialiasing: 'fxaa' }))).toBe(true)
})

test('near texture detail is preserved and adapts to the supported texture size', () => {
  storage({ textureQuality: 'detail1024', textureFilter: 4 })
  const saved = readPreferences()
  expect(saved.textureQuality).toBe('detail1024')
  expect(detailResolution(saved.textureQuality, 4096)).toBe(1024)
  expect(detailResolution(saved.textureQuality, 768)).toBe(512)
  expect(detailResolution(saved.textureQuality, 128)).toBe(0)
  expect(detailResolution('high', 4096)).toBe(0)
})

test.each([256, 512, 1024] as const)('HiRes keeps the requested %i px per material across reloads', size => {
  storage({})
  const textureQuality = `hires${size}` as const
  writePreferences({ ...readPreferences(), textureQuality })
  const saved = readPreferences()
  expect(saved.textureQuality).toBe(textureQuality)
  expect(highResolution(saved.textureQuality)).toBe(true)
  expect(detailResolution(saved.textureQuality, 8192)).toBe(size)
})

test('HiRes steps down until the full atlas including gutters fits the GPU', () => {
  expect(detailResolution('hires1024', 4352)).toBe(1024)
  expect(detailResolution('hires1024', 4096)).toBe(512)
  expect(detailResolution('hires1024', 2176)).toBe(512)
  expect(detailResolution('hires1024', 2048)).toBe(256)
  expect(detailResolution('hires512', 1088)).toBe(256)
  expect(detailResolution('hires256', 1087)).toBe(0)
})

test('HiRes is a custom choice and all existing presets retain their texture modes', () => {
  const custom = readGraphics({ textureQuality: 'hires512' })
  expect(matchPreset(custom)).toBe(-1)
  expect(graphicsPresets.map((_, index) => applyPreset(custom, index).textureQuality)).toEqual(
    ['low', 'high', 'high', 'high', 'detail512', 'detail1024', 'detail1024'])
  expect(highResolution('detail512')).toBe(false)
  expect(highResolution('high')).toBe(false)
})

test('invalid stored choices fall back and individual audio levels stay in range', () => {
  storage({ engine: 'unknown', quality: 'custom', shader: 'unknown', rayTracing: 1, textureQuality: 'maximum', textureFilter: 64, weatherQuality: 'maximum',
    audioLevels: { ambient: -1, movement: 9, actions: 'loud', ui: .24 } })
  const loaded = readPreferences()
  expect(loaded).toMatchObject({
    engine: 'webgl', quality: 'normal', shader: 'auto', rayTracing: false, textureQuality: 'high', textureFilter: 4, weatherQuality: 'auto',
    audioLevels: { music: .35, ambient: 0, movement: 1, actions: 1, ui: .24 },
  })
  expect(activeShader(loaded)).toBe('pbr')
})
