import type { IslandBiome } from './biomes'
import { splitExpeditionSeed } from './expedition-density'
import { hashAt, seedHash } from './noise'
import { advanceDaylight, blendSky, calmSky, nightSky, skyPresets } from './night-sky'
import type { SkyFrame, SkyPreset } from './night-sky'

import { atmosphereForBiome } from './biome-atmosphere'
import type { BiomeAtmosphere } from './biome-atmosphere'
import { blendEffects, noEffect, sampleEffect } from './island-effects'
import type { EffectId, EffectFrame } from './island-effects'
import { patterns } from './weather-patterns'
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
}
export type WindTravel = [east: number, south: number]
export const clearWeather: WeatherFrame = {
  ...patterns.clear, wetness: 0, snowCover: 0, east: .12, south: .07, flash: 0, sky: calmSky, effect: noEffect,
}
export const WEATHER_PHASE = 384
export const WEATHER_BLEND = 56
const GROUND_DRY_SECONDS = 48
const SNOW_SETTLE_SECONDS = 52
const SNOW_MELT_SECONDS = WEATHER_BLEND + 64
const LIGHTNING_INTERVAL = 8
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
  const blend = (key: keyof Conditions | 'wetness' | 'snowCover' | 'east' | 'south' | 'flash') =>
    from[key] + (to[key] - from[key]) * alpha
  return {
    label: alpha < .5 ? from.label : to.label,
    cloud: blend('cloud'), fog: blend('fog'), rain: blend('rain'), snow: blend('snow'), wind: blend('wind'),
    ash: blend('ash'), sand: blend('sand'), embers: blend('embers'),
    wetness: blend('wetness'),
    snowCover: blend('snowCover'),
    east: blend('east'), south: blend('south'), storms: blend('storms'), flash: blend('flash'),
    sky: blendSky(from.sky, to.sky, alpha),
    effect: blendEffects(from.effect, to.effect, alpha),
    lightningBearing: to.lightningBearing ?? from.lightningBearing,
    thunder: alpha < .5 ? from.thunder : to.thunder,
  }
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
    this.seed = seedHash(splitExpeditionSeed(seed).base)
    this.atmosphere = atmosphereForBiome(biome)
    this.choices = Object.entries(this.atmosphere.weather) as [PatternId, number][]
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
    const frame = blendWeather(this.start, this.end, phaseBlend(time))
    frame.wetness = Math.max(frame.rain, this.start.rain * (1 - phaseBlend(time, GROUND_DRY_SECONDS)))
    // Recover accumulation directly from the shared weather clock, including on a late join.
    const snowBlend = phaseBlend(time, this.end.snow >= this.start.snow ? SNOW_SETTLE_SECONDS : SNOW_MELT_SECONDS)
    frame.snowCover = Math.max(frame.snow * .24, this.start.snow + (this.end.snow - this.start.snow) * snowBlend)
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
    return { ...frame, sky, effect, label }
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

  private atPhase(phase: number): WeatherFrame {
    let chance = this.total * hashAt(phase, 197, 0, this.seed)
    let selected = patterns.clear
    for (const [key, weight] of this.choices) {
      chance -= weight
      if (chance < 0) {
        selected = patterns[key]
        break
      }
    }
    if (this.forced) selected = patterns[this.forced]
    const heading = hashAt(phase, 198, 0, this.seed) * Math.PI * 2
    return { ...clearWeather, ...selected, east: Math.sin(heading) * selected.wind, south: Math.cos(heading) * selected.wind }
  }
}
