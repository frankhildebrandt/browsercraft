import { readGraphics, type GraphicsSettings } from '../render/graphics-quality'
import { readAudioLevels, type AudioSettings } from '../game/sound/mix-settings'
import type { ViewMode } from '../game/follow-camera'
import { MAX_VIEW_DISTANCE, MIN_VIEW_DISTANCE } from '../world/grid'
import { readLodQuality } from '../world/lod-quality'
import type { LodQuality } from '../world/lod-quality'
import { optimalGoals, type OptimalGoal } from '../render/optimal-graphics'

export interface Preferences extends GraphicsSettings, AudioSettings {
  engine: 'webgl' | 'webgpu'
  sensitivity: number
  distance: number
  lodQuality: LodQuality
  view: ViewMode
  tutorial: boolean
  debug: boolean
  optimalTarget: OptimalGoal
}

const defaults: Preferences = {
  ...readGraphics({}), engine: 'webgl', sensitivity: .22, distance: 4, lodQuality: 'standard', view: 'first', volume: .55,
  audioLevels: readAudioLevels(undefined), muted: false, tutorial: true, debug: false, optimalTarget: 'balanced',
}

function defaultPreferences(): Preferences { return { ...defaults, audioLevels: { ...defaults.audioLevels } } }

function within(value: unknown, low: number, high: number, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(low, Math.min(value, high)) : fallback
}

export function readPreferences(): Preferences {
  try {
    const value = JSON.parse(localStorage.getItem('wuerfelwild.preferences') ?? 'null')
    if (!value || typeof value !== 'object') return defaultPreferences()
    return {
      engine: value.engine === 'webgpu' ? 'webgpu' : defaults.engine,
      sensitivity: within(value.sensitivity, .06, .65, defaults.sensitivity),
      distance: Math.round(within(value.distance, MIN_VIEW_DISTANCE, MAX_VIEW_DISTANCE, defaults.distance)),
      ...readGraphics(value),
      lodQuality: readLodQuality(value.lodQuality),
      view: value.view === 'third' ? 'third' : 'first',
      volume: within(value.volume, 0, 1, defaults.volume),
      audioLevels: readAudioLevels(value.audioLevels),
      muted: value.muted === true,
      tutorial: value.tutorial !== false,
      debug: value.debug === true,
      optimalTarget: typeof value.optimalTarget === 'string' && Object.hasOwn(optimalGoals, value.optimalTarget)
        ? value.optimalTarget as OptimalGoal : defaults.optimalTarget,
    }
  } catch {
    return defaultPreferences()
  }
}

export function writePreferences(value: Preferences) {
  try { localStorage.setItem('wuerfelwild.preferences', JSON.stringify(value)) } catch { /* Settings still apply in this tab. */ }
}
