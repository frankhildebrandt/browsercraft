import type { Quality } from '../render/renderer'
import type { ViewMode } from '../game/follow-camera'
import { MAX_VIEW_DISTANCE, MIN_VIEW_DISTANCE } from '../world/grid'
import { readLodQuality } from '../world/lod-quality'
import type { LodQuality } from '../world/lod-quality'

export interface Preferences {
  sensitivity: number
  distance: number
  quality: Quality
  lodQuality: LodQuality
  view: ViewMode
  volume: number
  muted: boolean
  tutorial: boolean
  debug: boolean
}

const defaults: Preferences = {
  sensitivity: .22, distance: 4, quality: 'normal', lodQuality: 'standard', view: 'first', volume: .55,
  muted: false, tutorial: true, debug: false,
}

function within(value: unknown, low: number, high: number, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(low, Math.min(value, high)) : fallback
}

export function readPreferences(): Preferences {
  try {
    const value = JSON.parse(localStorage.getItem('wuerfelwild.preferences') ?? 'null')
    if (!value || typeof value !== 'object') return { ...defaults }
    return {
      sensitivity: within(value.sensitivity, .06, .65, defaults.sensitivity),
      distance: Math.round(within(value.distance, MIN_VIEW_DISTANCE, MAX_VIEW_DISTANCE, defaults.distance)),
      quality: value.quality === 'reduced' ? 'reduced' : 'normal',
      lodQuality: readLodQuality(value.lodQuality),
      view: value.view === 'third' ? 'third' : 'first',
      volume: within(value.volume, 0, 1, defaults.volume),
      muted: value.muted === true,
      tutorial: value.tutorial !== false,
      debug: value.debug === true,
    }
  } catch {
    return { ...defaults }
  }
}

export function writePreferences(value: Preferences) {
  try { localStorage.setItem('wuerfelwild.preferences', JSON.stringify(value)) } catch { /* Settings still apply in this tab. */ }
}
