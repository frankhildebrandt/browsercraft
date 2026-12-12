import type { IslandBiome } from './biomes'
import { splitExpeditionSeed } from './expedition-density'
import { hashAt, seedHash } from './noise'
import { advanceDaylight, blendSky, calmSky, DAY_LENGTH, nightSky, skyPresets } from './night-sky'
import type { SkyFrame, SkyPreset } from './night-sky'

import { atmosphereForBiome } from './biome-atmosphere'
import type { BiomeAtmosphere } from './biome-atmosphere'
import { blendEffects, noEffect, sampleEffect } from './island-effects'
import type { EffectId, EffectFrame } from './island-effects'
import { conditionKeys, patterns } from './weather-patterns'
import type { Conditions, PatternId } from './weather-patterns'
export { validWeatherOverride, weatherChoices } from './weather-patterns'
export type { PatternId } from './weather-patterns'

export interface WeatherFrame extends Conditions {
  label: string
  wetness: number
  snowCover: number
  east: number
  south: number
  flash: number
  sky: SkyFrame
  effect: EffectFrame
  lightningBearing?: number
  thunder?: number
  /** Strength of a rainbow opposite the sun: rain falling while the sun shines through a broken sky. */
  rainbow: number
}
export type WindTravel = [east: number, south: number]
export const clearWeather: WeatherFrame = {
  ...patterns.clear, wetness: 0, snowCover: 0, east: .12, south: .07, flash: 0, sky: calmSky, effect: noEffect, rainbow: 0,
}
export const WEATHER_PHASE = 384
export const WEATHER_BLEND = 56
const GROUND_DRY_SECONDS = 48
/** How often a liner port lies under coal smoke island-wide, as a weight beside the weather of its biome. */
const HARBOUR_HAZE_WEIGHT = 16
const SNOW_SETTLE_SECONDS = 52
const SNOW_MELT_SECONDS = WEATHER_BLEND + 64
const LIGHTNING_INTERVAL = 8
const SHEET_INTERVAL = 5
/** How white and how wet hail leaves the ground while it falls. */
const HAIL_COVER = .36
const HAIL_WETNESS = .62

/**
 * Strength of a rainbow: it needs falling rain, sunlight through a broken sky and a sun neither below the horizon
 * nor too high, since the bow stands 42° opposite the sun.
 */
export function rainbowStrength({ rain, cloud, fog }: Conditions, dayTime: number) {
  const sun = Math.sin(dayTime / DAY_LENGTH * Math.PI * 2)
  const height = smooth(.02, .14, sun) * (1 - smooth(.55, .75, sun))
  return smooth(.08, .3, rain) * (1 - smooth(.42, .7, cloud)) * (1 - smooth(.3, .6, fog)) * height
}

function smooth(edge0: number, edge1: number, value: number) {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}
const phaseBlend = (time: number, seconds = WEATHER_BLEND) => {
  const t = Math.min(1, (time % WEATHER_PHASE) / seconds)
  return t * t * (3 - 2 * t)
}

export const validWeatherTime = (time: unknown): time is number =>
  typeof time === 'number' && Number.isFinite(time) && time >= 0 && time < 1e12

export const validWindTravel = (travel: unknown): travel is WindTravel =>
  Array.isArray(travel) && travel.length === 2 &&
  [travel[0], travel[1]].every(value => typeof value === 'number' && Math.abs(value) < 1e12)

export function advanceWind(travel: WindTravel, time: number, dt: number, climate: IslandWeather): WindTravel {
  const [east, south] = climate.windAt(time + dt / 2)
  return [travel[0] + east * dt, travel[1] + south * dt]
}

export function blendWeather(from: WeatherFrame, to: WeatherFrame, alpha: number): WeatherFrame {
  const blend = (key: keyof Conditions | 'wetness' | 'snowCover' | 'east' | 'south' | 'flash' | 'rainbow') =>
    from[key] + (to[key] - from[key]) * alpha
  const frame: WeatherFrame = {
    ...to,
    label: alpha < .5 ? from.label : to.label,
    wetness: blend('wetness'),
    snowCover: blend('snowCover'),
    east: blend('east'), south: blend('south'), flash: blend('flash'), rainbow: blend('rainbow'),
    sky: blendSky(from.sky, to.sky, alpha),
    effect: blendEffects(from.effect, to.effect, alpha),
    lightningBearing: to.lightningBearing ?? from.lightningBearing,
    thunder: alpha < .5 ? from.thunder : to.thunder,
  }
  for (const key of conditionKeys) frame[key] = blend(key)
  return frame
}

export class IslandWeather {
  private readonly seed: number
  private readonly choices: [PatternId, number][]
  private readonly total: number
  readonly atmosphere: BiomeAtmosphere
  private phase = -1
  private start = { ...clearWeather }
  private end = { ...clearWeather }
  private forced: PatternId | null = null
  skyOverride: SkyPreset | null = null
  effectOverride: EffectId | null = null

  constructor(seed: string, biome: IslandBiome) {
    const { base, linerPort } = splitExpeditionSeed(seed)
    this.seed = seedHash(base)
    this.atmosphere = atmosphereForBiome(biome)
    this.choices = Object.entries(this.atmosphere.weather) as [PatternId, number][]
    if (linerPort) this.choices.push(['harbourHaze', HARBOUR_HAZE_WEIGHT])
    this.total = this.choices.reduce((total, [, weight]) => total + weight, 0)
  }

  get override() { return this.forced }

  setOverride(pattern: PatternId | null) {
    if (pattern === this.forced) return
    this.forced = pattern
    this.phase = -1
  }

  sample(time: number, dayTime = advanceDaylight(78, time)): WeatherFrame {
    this.prepare(time)
    const blend = phaseBlend(time)
    const frame = blend === 1 || this.start === this.end ? { ...this.end } : blendWeather(this.start, this.end, blend)
    frame.wetness = Math.max(frame.rain, this.start.rain * (1 - phaseBlend(time, GROUND_DRY_SECONDS)))
    // Recover accumulation directly from the shared weather clock, including on a late join.
    const snowBlend = phaseBlend(time, this.end.snow >= this.start.snow ? SNOW_SETTLE_SECONDS : SNOW_MELT_SECONDS)
    frame.snowCover = Math.max(frame.snow * .24, this.start.snow + (this.end.snow - this.start.snow) * snowBlend,
      frame.hail * HAIL_COVER)
    frame.wetness = Math.max(frame.wetness, frame.hail * HAIL_WETNESS)
    const sky = nightSky(this.seed, time, dayTime, frame.cloud, frame.fog, this.atmosphere.sky, this.skyOverride)
    const effect = sampleEffect(this.atmosphere.effects, this.effectOverride, this.seed, time, dayTime, frame)
    const skyLabel = sky.strength > .25 ? skyPresets[sky.effect].label : sky.stars > .75 ? 'Sternennacht' : undefined
    const label = skyLabel ? `${frame.label} · ${skyLabel}` : frame.label
    const strikes = Math.floor(time / LIGHTNING_INTERVAL)
    const strikeTime = strikes * LIGHTNING_INTERVAL + 1.1 + 3.4 * hashAt(strikes, 13, 0, this.seed)
    const strikeAge = time - strikeTime
    const delay = .65 + hashAt(strikes, 14, 0, this.seed) * 1.45
    // The eight-second lightning slots divide the weather phase exactly.
    const storms = this.start.storms + (this.end.storms - this.start.storms) * phaseBlend(strikeTime)
    const lightning = storms > .28 && hashAt(strikes, 15, 0, this.seed) < storms * .73
    if (lightning && strikeAge >= 0 && strikeAge < .3) {
      frame.flash = Math.exp(-strikeAge * 13) * storms
      frame.lightningBearing = hashAt(strikes, 20, 0, this.seed) * Math.PI * 2
    }
    if (lightning && strikeAge >= delay && strikeAge < delay + .45) frame.thunder = strikes
    else if (!lightning) this.sheetLightning(frame, time)
    frame.rainbow = rainbowStrength(frame, dayTime)
    frame.sky = sky
    frame.effect = effect
    frame.label = label
    return frame
  }

  /**
   * Light distant clouds from within, without thunder, while sheet lightning plays on the horizon. Each discharge
   * flickers in two quick pulses through the cloud bank.
   */
  private sheetLightning(frame: WeatherFrame, time: number) {
    const slot = Math.floor(time / SHEET_INTERVAL)
    const start = slot * SHEET_INTERVAL + .4 + 2.6 * hashAt(slot, 31, 0, this.seed)
    const age = time - start
    const sheet = this.start.sheet + (this.end.sheet - this.start.sheet) * phaseBlend(start)
    if (sheet < .2 || hashAt(slot, 32, 0, this.seed) > sheet * .8 || age < 0 || age > .9) return
    const pulse = Math.exp(-age * 9) + .6 * Math.exp(-Math.abs(age - .32) * 18)
    frame.flash = Math.max(frame.flash, pulse * sheet * .62)
    frame.lightningBearing = hashAt(slot, 33, 0, this.seed) * Math.PI * 2
  }

  windAt(time: number): WindTravel {
    this.prepare(time)
    const blend = phaseBlend(time)
    return [this.start.east + (this.end.east - this.start.east) * blend,
      this.start.south + (this.end.south - this.start.south) * blend]
  }

  /** Read the next weather phase once its transition has completed. */
  forecast(time: number, dayTime: number): WeatherFrame {
    const next = (Math.floor(time / WEATHER_PHASE) + 1) * WEATHER_PHASE + WEATHER_BLEND
    return this.sample(next, advanceDaylight(dayTime, next - time))
  }

  private prepare(time: number) {
    const phase = Math.floor(time / WEATHER_PHASE)
    if (phase === this.phase) return
    this.phase = phase
    this.end = this.atPhase(phase)
    this.start = phase ? this.atPhase(phase - 1) : this.end
  }

  private draw(phase: number, skip?: PatternId, other?: PatternId): PatternId {
    let total = this.total
    if (skip) {
      for (const [key, weight] of this.choices) if (key === skip || key === other) total -= weight
      if (total <= 0) return skip
    }
    let chance = total * hashAt(phase, skip ? 199 : 197, 0, this.seed)
    for (const [key, weight] of this.choices) {
      if (key === skip || key === other) continue
      chance -= weight
      if (chance < 0) return key
    }
    return 'clear'
  }

  /** Even phases are fixed. Resolve repeats only in the gaps, so a late join needs no weather history. */
  private automatic(phase: number) {
    const chosen = this.draw(phase)
    if (phase % 2 === 0) return chosen
    const before = this.draw(phase - 1), after = this.draw(phase + 1)
    return chosen === before || chosen === after ? this.draw(phase, before, after) : chosen
  }

  private atPhase(phase: number): WeatherFrame {
    const selected = patterns[this.forced ?? this.automatic(phase)]
    const heading = hashAt(phase, 198, 0, this.seed) * Math.PI * 2
    return { ...clearWeather, ...selected, east: Math.sin(heading) * selected.wind, south: Math.cos(heading) * selected.wind }
  }
}
