import { afterEach, expect, test, vi } from 'vitest'
import { readPreferences } from '../src/save/preferences'
import { ElementCache } from '../src/ui/element-cache'
import { PauseSettings } from '../src/ui/pause-settings'
import { pauseSettingsLayout } from '../src/ui/pause-settings-layout'

afterEach(() => vi.unstubAllGlobals())

function settingsDialog() {
  const elements = new Map<string, EventTarget>()
  for (const id of ['pause', 'debug-panel', ...Array.from(pauseSettingsLayout.matchAll(/id="([^"]+)"/g), match => match[1])]) {
    const querySelectorAll = () => []
    elements.set(id, Object.assign(new EventTarget(), { querySelectorAll, options: [], disabled: false }))
  }
  vi.stubGlobal('document', { getElementById: (id: string) => elements.get(id) })
  vi.stubGlobal('localStorage', { getItem: () => null })
  vi.stubGlobal('addEventListener', vi.fn())
  const dom = new ElementCache()
  const setting = vi.fn()
  const dialog = new PauseSettings(dom, { setting, graphicsPreset: vi.fn(), graphicsOptimal: vi.fn(), renderSize: () => [800, 600] })
  dialog.render(readPreferences())
  return { dialog, dom, setting, engine: dom.get<HTMLSelectElement>('engine'), optimal: dom.get<HTMLButtonElement>('graphics-optimal') }
}

test('the pending selection and the active renderer are distinct until the engine switch completes', () => {
  const { dialog, dom, engine, optimal, setting } = settingsDialog()
  expect(engine.value).toBe('webgl')
  engine.value = 'webgpu'
  engine.dispatchEvent(new Event('change'))
  expect(setting).toHaveBeenCalledWith('engine', 'webgpu')
  dialog.engineStatus('webgl', 'WebGPU startet …', true)
  expect(dom.get('graphics-engine-status').textContent).toContain('WebGL 2 ist aktiv.')
  expect(engine.value).toBe('webgpu')
  expect(engine.disabled).toBe(true)
  expect(optimal.disabled).toBe(true)
  dialog.engineStatus('webgpu', '', false)
  expect(engine.disabled).toBe(false)
  expect(optimal.disabled).toBe(false)
  expect(dom.get<HTMLInputElement>('graphics-preset').disabled).toBe(false)
  expect(dom.get('graphics-webgpu-help').hidden).toBe(false)
  dialog.engineStatus('webgl', 'WebGPU wurde unterbrochen.', false)
  dialog.render(readPreferences())
  expect(dom.get('graphics-engine-status').textContent).toContain('WebGPU wurde unterbrochen.')
  expect(engine.value).toBe('webgl')
  expect(optimal.disabled).toBe(false)
})

test('the texture selector distinguishes HiRes materials from near detail and keeps the choice across engines', () => {
  const { dialog, dom, setting } = settingsDialog()
  const textures = dom.get<HTMLSelectElement>('textureQuality')
  expect(textures.value).toBe('high')
  for (const size of [256, 512, 1024]) {
    expect(pauseSettingsLayout).toContain(`<option value="detail${size}">Nahdetails · ${size} px</option>`)
    expect(pauseSettingsLayout).toContain(`<option value="hires${size}">HiRes · ${size} px</option>`)
  }
  textures.value = 'hires512'
  textures.dispatchEvent(new Event('change'))
  expect(setting).toHaveBeenCalledWith('textureQuality', 'hires512')
  dialog.engineStatus('webgpu', '', false)
  dialog.render({ ...readPreferences(), engine: 'webgpu', textureQuality: 'hires512' })
  expect(textures.value).toBe('hires512')
  expect(textures.disabled).toBe(false)
})

test('the engine cannot change during an optimal graphics measurement', () => {
  const { dialog, engine } = settingsDialog()
  dialog.optimalStatus('Messung läuft …', true)
  expect(engine.disabled).toBe(true)
  dialog.optimalStatus('Fertig', false)
  expect(engine.disabled).toBe(false)
})

test('shadow, weather and post settings stay available when switching renderers', () => {
  const { dialog, dom, setting } = settingsDialog()
  const preferences = { ...readPreferences(), quality: 'reduced', shadowSoftness: 'wide', bloom: 'strong' } as const
  dialog.engineStatus('webgpu', '', false)
  dialog.render({ ...preferences, engine: 'webgpu' })
  expect(pauseSettingsLayout).not.toContain('data-webgl')
  const resolution = dom.get<HTMLSelectElement>('shadowResolution')
  resolution.value = '2048'
  resolution.dispatchEvent(new Event('change'))
  const softness = dom.get<HTMLSelectElement>('shadowSoftness')
  expect(softness.value).toBe('wide')
  softness.value = 'sharp'
  softness.dispatchEvent(new Event('change'))
  const weather = dom.get<HTMLSelectElement>('weatherQuality')
  weather.value = 'extreme'
  weather.dispatchEvent(new Event('change'))
  dom.get('bloom').dispatchEvent(new Event('change'))
  expect(setting.mock.calls).toEqual([['shadowResolution', '2048'], ['shadowSoftness', 'sharp'],
    ['weatherQuality', 'extreme'], ['bloom', 'strong']])
  dialog.engineStatus('webgl', '', false)
  expect(resolution.value).toBe('2048')
  expect(softness.value).toBe('sharp')
  expect(dom.get<HTMLSelectElement>('bloom').value).toBe('strong')
})
