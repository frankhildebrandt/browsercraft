import { stormFlash } from 'slop3.js/simulation/lightning'
import { PhaseChoices } from 'slop3.js/simulation/phase-choices'
import { rainbowStrength, surfaceCover } from 'slop3.js/simulation/precipitation'
import { mix, smooth } from 'slop3.js/animation/interpolation'
import type { WorldBiome } from './biomes'
import { isMoonBiome } from './moon/biomes'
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
export const orbitalWeather: WeatherFrame = {
  ...clearWeather, east: 0, south: 0, wind: 0, cloud: 0, label: 'Sternenhimmel', sky: { ...calmSky, stars: 1 },
}
export const WEATHER_PHASE = 384
export const WEATHER_BLEND = 56
/** How often a liner port lies under coal smoke island-wide, as a weight beside the weather of its biome. */
const HARBOUR_HAZE_WEIGHT = 16
const phaseBlend = (time: number) => smooth((time % WEATHER_PHASE) / WEATHER_BLEND)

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
  private readonly choices: PhaseChoices<PatternId>
  readonly atmosphere: BiomeAtmosphere
  private phase = -1
  private start = { ...clearWeather }
  private end = { ...clearWeather }
  private forced: PatternId | null = null
  skyOverride: SkyPreset | null = null
  effectOverride: EffectId | null = null

  private readonly lunar: boolean

  constructor(seed: string, biome: WorldBiome) {
    const { base, linerPort } = splitExpeditionSeed(seed)
    this.seed = seedHash(base)
    this.lunar = isMoonBiome(biome)
    this.atmosphere = isMoonBiome(biome) ? { name: orbitalWeather.label, weather: { clear: 1 }, effects: ['none'], sky: {},
      palette: [0x020415, 0x18223d, 0xf8f2ec, 0x7890b5, 1] } : atmosphereForBiome(biome)
    const choices = Object.entries(this.atmosphere.weather) as [PatternId, number][]
    if (linerPort) choices.push(['harbourHaze', HARBOUR_HAZE_WEIGHT])
    this.choices = new PhaseChoices(choices, this.seed)
  }

  get override() { return this.forced }

  setOverride(pattern: PatternId | null) {
    if (pattern === this.forced) return
    this.forced = pattern
    this.phase = -1
  }

  sample(time: number, dayTime = advanceDaylight(78, time)): WeatherFrame {
    if (this.lunar) return { ...orbitalWeather }
    this.prepare(time)
    const blend = phaseBlend(time)
    const frame = blend === 1 || this.start === this.end ? { ...this.end } : blendWeather(this.start, this.end, blend)
    Object.assign(frame, surfaceCover(this.start, this.end, frame, time % WEATHER_PHASE))
    const sky = nightSky(this.seed, time, dayTime, frame.cloud, frame.fog, this.atmosphere.sky, this.skyOverride)
    const effect = sampleEffect(this.atmosphere.effects, this.effectOverride, this.seed, time, dayTime, frame)
    const skyLabel = sky.strength > .25 ? skyPresets[sky.effect].label : sky.stars > .75 ? 'Sternennacht' : undefined
    const label = skyLabel ? `${frame.label} · ${skyLabel}` : frame.label
    Object.assign(frame, stormFlash(this.seed, time, this.stormsAt, this.sheetAt))
    frame.rainbow = rainbowStrength(frame, Math.sin(dayTime / DAY_LENGTH * Math.PI * 2))
    frame.sky = sky
    frame.effect = effect
    frame.label = label
    return frame
  }

  private readonly stormsAt = (time: number) => mix(this.start.storms, this.end.storms, phaseBlend(time))
  private readonly sheetAt = (time: number) => mix(this.start.sheet, this.end.sheet, phaseBlend(time))

  windAt(time: number): WindTravel {
    if (this.lunar) return [0, 0]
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
    const selected = patterns[this.forced ?? this.choices.at(phase)]
    const heading = hashAt(phase, 198, 0, this.seed) * Math.PI * 2
    return { ...clearWeather, ...selected, east: Math.sin(heading) * selected.wind, south: Math.cos(heading) * selected.wind }
  }
}
