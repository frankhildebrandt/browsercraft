import { hashAt } from './noise'

export const DAY_LENGTH = 480

export const skyPresets = {
  quiet: { label: 'Ruhiger Himmel', code: 0 },
  galaxy: { label: 'Milchstraße', code: 1 },
  meteors: { label: 'Sternschnuppennacht', code: 2 },
  aurora: { label: 'Grünes Polarlicht', code: 3 },
  violetAurora: { label: 'Violettes Polarlicht', code: 4 },
  moonHalo: { label: 'Mondhalo', code: 5 },
  copperMoon: { label: 'Kupfermond', code: 6 },
  nightClouds: { label: 'Leuchtende Nachtwolken', code: 7 },
  sunset: { label: 'Violett-oranger Abendhimmel', code: 8 },
  goldSunset: { label: 'Goldener Sonnenuntergang', code: 9 },
} as const

export type SkyPreset = keyof typeof skyPresets
export const validSkyOverride = (value: unknown): value is SkyPreset | null =>
  value === null || (typeof value === 'string' && Object.hasOwn(skyPresets, value))

export interface SkyFrame {
  stars: number
  effect: SkyPreset
  strength: number
  bearing: number
  variant: number
  moonPhase: number
  priority: number
}

export const calmSky: SkyFrame = { stars: 0, effect: 'quiet', strength: 0, bearing: 0, variant: .5, moonPhase: .5, priority: 0 }

const nightEvents = [
  ['aurora', .075, .165], ['violetAurora', .035, .065], ['galaxy', .065, .055], ['meteors', .045, .04],
  ['moonHalo', .035, .04], ['copperMoon', .025, .025], ['nightClouds', .045, .045],
] as const
const dusk = DAY_LENGTH / 2 - 5
const midnight = DAY_LENGTH * .75
const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x))
  return t * t * (3 - 2 * t)
}

function specialNight(chance: number, polar: boolean): SkyPreset {
  for (const [event, regular, cold] of nightEvents) {
    chance -= polar ? cold : regular
    if (chance < 0) return event
  }
  return 'quiet'
}

function evening(effect: SkyPreset) { return effect === 'sunset' || effect === 'goldSunset' }

function darknessAt(time: number) { return smooth((-Math.sin(time / DAY_LENGTH * Math.PI * 2) - .12) / .42) }
function sunsetAt(time: number) { return smooth(1 - Math.abs(time - dusk) / 34) * smooth((249 - time) / 10) }

/** Move an explicitly selected sky into view when the island is at the wrong time of day. */
export function timeForSky(time: number, effect: SkyPreset | null) {
  if (!effect || effect === 'quiet') return time
  if (evening(effect)) return sunsetAt(time) > .85 ? time : dusk
  return darknessAt(time) > .85 ? time : midnight
}

/** Assign rare skies by island and day, then fade them with twilight and visibility. */
export function nightSky(seed: number, polar: boolean, weatherTime: number, dayTime: number, cloud: number, fog: number,
  override: SkyPreset | null = null): SkyFrame {
  const day = Math.round((weatherTime - dayTime) / DAY_LENGTH + .000001)
  const darkness = darknessAt(dayTime)
  const transparency = (1 - cloud ** 1.4) * (1 - fog * .92)
  const stars = darkness * transparency
  const sunsetWindow = sunsetAt(dayTime)
  const duskRoll = hashAt(day, 243, 0, seed)
  let effect = override ?? 'quiet'
  if (override === null) {
    if (darkness > 0) effect = specialNight(hashAt(day, 241, 0, seed), polar)
    else if (sunsetWindow > 0 && duskRoll < .36) effect = duskRoll < .21 ? 'sunset' : 'goldSunset'
  }
  const visibility = evening(effect) ? smooth((.81 - cloud) / .69) * (1 - fog * .82) : transparency ** 1.4
  const strength = effect === 'quiet' ? 0 : (evening(effect) ? sunsetWindow : darkness) * (override === null ? visibility : 1)
  const phase = day / 9 + hashAt(0, 244, 0, seed)
  return { effect, stars, strength, bearing: (hashAt(day, 242, 0, seed) - .5) * 1.9,
    variant: hashAt(day, 245, 0, seed), moonPhase: phase - Math.floor(phase), priority: override === null ? 0 : strength }
}

export function blendSky(from: SkyFrame, to: SkyFrame, alpha: number): SkyFrame {
  if (from === to || alpha === 0) return from
  if (alpha === 1) return to
  const stars = from.stars + (to.stars - from.stars) * alpha
  if (from.effect === to.effect && from.bearing === to.bearing && from.variant === to.variant && from.moonPhase === to.moonPhase) {
    return { ...from, stars, strength: from.strength + (to.strength - from.strength) * alpha,
      priority: from.priority + (to.priority - from.priority) * alpha }
  }
  const early = alpha < .5
  const selected = early ? from : to
  const scale = Math.abs(1 - alpha * 2)
  return { ...selected, stars,
    strength: selected.strength * scale, priority: selected.priority * scale }
}
