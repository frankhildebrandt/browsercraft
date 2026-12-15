import { afterEach, expect, test, vi } from 'vitest'
import { GraphicsEngine } from '../src/game/graphics-engine'
import { readPreferences, type Preferences } from '../src/save/preferences'

afterEach(() => vi.unstubAllGlobals())

function setup(saved: Preferences['engine'] = 'webgl', search = '') {
  let json = JSON.stringify({ engine: saved, quality: 'ultra', lodQuality: 'standard' })
  vi.stubGlobal('localStorage', { getItem: () => json, setItem: (_key: string, value: string) => { json = value } })
  vi.stubGlobal('window', { isSecureContext: true, location: { search } })
  vi.stubGlobal('navigator', { gpu: {} })
  const prefs = readPreferences()
  const renderer = {
    engine: 'webgl' as Preferences['engine'],
    useWebGl: vi.fn(() => { renderer.engine = 'webgl' }),
    useWebGpu: vi.fn(async (_failed: (error: unknown) => void) => { renderer.engine = 'webgpu' }),
  }
  const ui = { engineStatus: vi.fn(), preferences: vi.fn(), feedback: vi.fn() }
  const diagnostics = { error: vi.fn() }
  return { engine: new GraphicsEngine(renderer, prefs, ui, diagnostics), renderer, ui, prefs, diagnostics }
}

test.each([
  ['', false], ['?nativeTerrain', false], ['?nativeTerrain=0', false], ['?nativeTerrain=1', true],
] as const)('only an explicit URL opt-in enables native terrain with WebGPU (%s)', async (search, nativeTerrain) => {
  const { engine, renderer } = setup('webgpu', search)
  await engine.select('webgpu')
  expect(renderer.useWebGpu).toHaveBeenCalledExactlyOnceWith(expect.any(Function), { nativeTerrain })
  expect(readPreferences()).not.toHaveProperty('nativeTerrain')
})

test('switches in place and saves only the confirmed engine while retaining the WebGL profile', async () => {
  const { engine, renderer, ui, prefs } = setup()
  const pending = engine.select('webgpu')
  expect(ui.engineStatus).toHaveBeenLastCalledWith('webgl', expect.stringContaining('startet'), true)
  expect(readPreferences().engine).toBe('webgl')
  await Promise.all([pending, engine.select('webgpu')])
  expect(renderer.useWebGpu).toHaveBeenCalledTimes(1)
  expect(ui.engineStatus).toHaveBeenLastCalledWith('webgpu', '', false)
  expect(readPreferences()).toEqual({ ...prefs, engine: 'webgpu', quality: 'ultra' })
  await engine.select('webgl')
  expect(renderer.useWebGl).toHaveBeenCalledOnce()
  expect(ui.engineStatus).toHaveBeenLastCalledWith('webgl', '', false)
  expect(readPreferences()).toEqual({ ...prefs, engine: 'webgl', quality: 'ultra' })
})

test.each([true, false])('restores WebGL when a saved WebGPU preference is unavailable, secure=%s', async secure => {
  const { engine, renderer, ui, prefs } = setup('webgpu')
  vi.stubGlobal('window', { isSecureContext: secure })
  vi.stubGlobal('navigator', {})
  await engine.select(prefs.engine)
  expect(renderer.useWebGpu).not.toHaveBeenCalled()
  expect(readPreferences().engine).toBe('webgl')
  expect(ui.engineStatus).toHaveBeenLastCalledWith('webgl', expect.stringContaining(secure ? 'Browser' : 'HTTPS'), false)
})

test('a rejected adapter request unlocks the selector and allows another attempt', async () => {
  const { engine, renderer, ui, diagnostics } = setup()
  const error = new Error('No adapter')
  renderer.useWebGpu.mockRejectedValueOnce(error)
  await engine.select('webgpu')
  expect(diagnostics.error).toHaveBeenCalledWith('WebGPU', error)
  expect(ui.engineStatus).toHaveBeenLastCalledWith('webgl', expect.stringContaining('nicht gestartet'), false)
  await engine.select('webgpu')
  expect(readPreferences().engine).toBe('webgpu')
})

test('device loss restores the working renderer and informs a player outside the settings', async () => {
  const { engine, renderer, ui, prefs } = setup('webgpu')
  await engine.select(prefs.engine)
  const [lost] = renderer.useWebGpu.mock.calls[0]
  lost(new Error('Device lost'))
  expect(renderer.engine).toBe('webgl')
  expect(readPreferences().engine).toBe('webgl')
  expect(ui.feedback).toHaveBeenCalledWith(expect.stringContaining('WebGL 2'))
  expect(ui.engineStatus).toHaveBeenLastCalledWith('webgl', expect.stringContaining('unterbrochen'), false)
})
