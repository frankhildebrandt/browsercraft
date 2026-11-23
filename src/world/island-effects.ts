import { DAY_LENGTH } from './night-sky'
import { hashAt } from './noise'
import type { Conditions } from './weather-patterns'

export const effectPresets = {
  none: { label: 'Keine Umgebungseffekte' },
  mist: { label: 'Ziehender Bodennebel' },
  pollen: { label: 'Pollen im Wind' },
  fireflies: { label: 'Glühwürmchen' },
  spores: { label: 'Leuchtsporen' },
  wisps: { label: 'Irrlichter' },
  seaSpray: { label: 'Gischt an der Küste' },
  iceDust: { label: 'Treibende Eiskristalle' },
  sand: { label: 'Bodennaher Flugsand' },
  embers: { label: 'Glut und Funkenflug' },
} as const

export type EffectId = keyof typeof effectPresets
export const validEffectOverride = (value: unknown): value is EffectId | null =>
  value === null || (typeof value === 'string' && Object.hasOwn(effectPresets, value))

export interface EffectFrame { id: EffectId; strength: number; forced: boolean }
export const noEffect: EffectFrame = { id: 'none', strength: 0, forced: false }

const PERIOD = 154
export function sampleEffect(pool: readonly EffectId[], override: EffectId | null, seed: number, time: number,
  dayTime: number, weather: Conditions): EffectFrame {
  const phase = Math.floor(time / PERIOD)
  const elapsed = time % PERIOD
  const at = (index: number) => pool[Math.floor(hashAt(index, 2681, 0, seed) * pool.length)]
  const current = at(phase)
  const before = phase > 0 ? at(phase - 1) : current
  const blend = before !== current ? Math.min(1, elapsed / 13) : 1
  const id = override ?? (blend < .5 ? before : current)
  const fade = override === null ? Math.abs(blend * 2 - 1) : 1
  if (id === 'none') return noEffect
  if (override !== null) return { id, strength: .85, forced: true }
  const daylight = Math.max(0, Math.sin(dayTime / DAY_LENGTH * Math.PI * 2))
  const dry = 1 - weather.rain * .91
  switch (id) {
    case 'mist': return { id, strength: fade * (.28 + (1 - daylight) * .30 + weather.fog * .28), forced: false }
    case 'pollen': return { id, strength: fade * (.66 * daylight * dry), forced: false }
    case 'fireflies': return { id, strength: fade * (.72 * (1 - daylight) ** 3 * dry * (1 - weather.wind * .52)), forced: false }
    case 'wisps': return { id, strength: fade * (.22 + .60 * (1 - daylight) ** 2) * (1 - weather.rain * .60), forced: false }
    case 'spores': return { id, strength: fade * ((.15 + .48 * (1 - daylight)) * dry), forced: false }
    case 'seaSpray': return { id, strength: fade * (.22 + weather.wind * .64), forced: false }
    case 'iceDust': return { id, strength: fade * (.20 + weather.wind * .48), forced: false }
    case 'sand': return { id, strength: fade * ((.18 + weather.wind * .57) * dry), forced: false }
    case 'embers': return { id, strength: fade * (.48 * dry + weather.ash * .26), forced: false }
  }
}

export function blendEffects(from: EffectFrame, to: EffectFrame, alpha: number): EffectFrame {
  if (from.id === to.id) {
    return { id: to.id, forced: alpha < .5 ? from.forced : to.forced,
      strength: from.strength + (to.strength - from.strength) * alpha }
  }
  const effect = alpha < .5 ? from : to
  return { ...effect, strength: effect.strength * Math.abs(1 - 2 * alpha) }
}
