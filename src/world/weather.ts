import type { IslandBiome } from './biomes'
import { hashAt, seedHash } from './noise'
import { DAY_LENGTH, blendSky, calmSky, nightSky, skyPresets } from './night-sky'
import type { SkyFrame, SkyPreset } from './night-sky'

interface Conditions { cloud: number; fog: number; rain: number; snow: number; wind: number; storms: number }
interface Pattern extends Conditions { label: string }
const pattern = (label: string, overrides: Partial<Conditions> = {}): Pattern => ({
  label, cloud: .06, fog: 0, rain: 0, snow: 0, wind: .14, storms: 0, ...overrides,
})

const patterns = {
  clear: pattern('Klarer Himmel'),
  clouds: pattern('Leicht bewölkt', { cloud: .37, wind: .24 }),
  overcast: pattern('Stark bewölkt', { cloud: .78, fog: .18, wind: .28 }),
  fog: pattern('Nebel', { cloud: .45, fog: .86, wind: .08 }),
  wind: pattern('Windig · Leicht bewölkt', { cloud: .38, wind: .8 }),
  drizzle: pattern('Leichter Regen', { cloud: .73, fog: .24, rain: .34, wind: .28 }),
  mistRain: pattern('Nebel · Leichter Regen', { cloud: .77, fog: .68, rain: .3, wind: .09 }),
  rain: pattern('Starker Regen · Wind', { cloud: .92, fog: .46, rain: .78, wind: .61 }),
  monsoon: pattern('Monsun · Starker Wind', { cloud: .97, fog: .6, rain: 1, wind: .93 }),
  thunder: pattern('Gewitter · Starker Regen', { cloud: 1, fog: .43, rain: .82, wind: .76, storms: .92 }),
  monsoonStorm: pattern('Monsun · Gewitter', { cloud: 1, fog: .61, rain: 1, wind: 1, storms: 1 }),
  snow: pattern('Schneefall', { cloud: .7, fog: .28, snow: .58, wind: .2 }),
  blizzard: pattern('Schnee · Starker Wind', { cloud: .93, fog: .67, snow: 1, wind: .86 }),
  sleet: pattern('Schneeregen · Nebel', { cloud: .81, fog: .57, snow: .44, rain: .33, wind: .26 }),
}

export type PatternId = keyof typeof patterns
export const weatherChoices = (Object.keys(patterns) as PatternId[]).map(id => [id, patterns[id].label] as const)
export const validWeatherOverride = (value: unknown): value is PatternId | null =>
  value === null || (typeof value === 'string' && Object.hasOwn(patterns, value))
type Weights = Partial<Record<PatternId, number>>
const temperate: Weights = { clear: 25, clouds: 21, overcast: 11, fog: 9, wind: 10, drizzle: 13, mistRain: 6, rain: 8, thunder: 5 }
const tropical: Weights = { clear: 15, clouds: 14, overcast: 8, fog: 9, wind: 4, drizzle: 12, mistRain: 8,
  rain: 12, thunder: 9, monsoon: 13, monsoonStorm: 8 }
const cold: Weights = { clear: 17, clouds: 11, overcast: 13, fog: 13, wind: 8, snow: 25, blizzard: 13, sleet: 8 }
const dry: Weights = { clear: 47, clouds: 19, overcast: 8, wind: 23, drizzle: 3, rain: 3, thunder: 1 }
const climate: Partial<Record<IslandBiome, Weights>> = {
  regenwald: tropical, sumpf: tropical, schlamm: tropical, suedsee: tropical, mangroven: tropical,
  nebelwald: { ...tropical, fog: 22, mistRain: 18 }, ebenholzdschungel: tropical,
  mondseen: { ...temperate, clear: 33, fog: 16 }, leuchtmoor: { ...tropical, fog: 24, mistRain: 15 },
  kelpkueste: { ...temperate, wind: 32, drizzle: 16 }, perlenlagune: tropical,
  alpen: cold, winterlande: cold, frostfjord: cold, kristallhochland: cold, zedernhochland: cold,
  koenigsgipfel: cold, kreidebruch: { ...temperate, wind: 28 }, tafelkrone: dry,
  wueste: dry, steppe: dry, basaltwueste: dry, salzpfanne: dry, gipsduenen: dry, kupfercanyon: dry, vulkan: dry,
}

export interface WeatherFrame extends Conditions {
  label: string
  wetness: number
  snowCover: number
  east: number
  south: number
  flash: number
  sky: SkyFrame
  lightningBearing?: number
  thunder?: number
}
export type WindTravel = [east: number, south: number]
export const clearWeather: WeatherFrame = {
  ...patterns.clear, wetness: 0, snowCover: 0, east: .12, south: .07, flash: 0, sky: calmSky,
}
export const WEATHER_PHASE = 96
export const WEATHER_BLEND = 14
const GROUND_DRY_SECONDS = 48
const SNOW_SETTLE_SECONDS = 52
const SNOW_MELT_SECONDS = 78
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
    wetness: blend('wetness'),
    snowCover: blend('snowCover'),
    east: blend('east'), south: blend('south'), storms: blend('storms'), flash: blend('flash'),
    sky: blendSky(from.sky, to.sky, alpha),
    lightningBearing: to.lightningBearing ?? from.lightningBearing,
    thunder: alpha < .5 ? from.thunder : to.thunder,
  }
}

export class IslandWeather {
  private readonly seed: number
  private readonly choices: [PatternId, number][]
  private readonly total: number
  private readonly polar: boolean
  private phase = -1
  private start = { ...clearWeather }
  private end = { ...clearWeather }
  private forced: PatternId | null = null
  skyOverride: SkyPreset | null = null

  constructor(seed: string, biome: IslandBiome) {
    this.seed = seedHash(seed)
    this.choices = Object.entries(climate[biome] ?? temperate) as [PatternId, number][]
    this.polar = climate[biome] === cold
    this.total = this.choices.reduce((total, [, weight]) => total + weight, 0)
  }

  get override() { return this.forced }

  setOverride(pattern: PatternId | null) {
    if (pattern === this.forced) return
    this.forced = pattern
    this.phase = -1
  }

  sample(time: number, dayTime = (78 + time) % DAY_LENGTH): WeatherFrame {
    this.prepare(time)
    const frame = blendWeather(this.start, this.end, phaseBlend(time))
    frame.wetness = Math.max(frame.rain, this.start.rain * (1 - phaseBlend(time, GROUND_DRY_SECONDS)))
    // Recover accumulation directly from the shared weather clock, including on a late join.
    const snowBlend = phaseBlend(time, this.end.snow >= this.start.snow ? SNOW_SETTLE_SECONDS : SNOW_MELT_SECONDS)
    frame.snowCover = Math.max(frame.snow * .24, this.start.snow + (this.end.snow - this.start.snow) * snowBlend)
    const sky = nightSky(this.seed, this.polar, time, dayTime, frame.cloud, frame.fog, this.skyOverride)
    const label = sky.strength > .25 ? skyPresets[sky.effect].label : sky.stars > .75 ? 'Sternennacht' : frame.label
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
    return { ...frame, sky, label }
  }

  windAt(time: number): WindTravel {
    this.prepare(time)
    const blend = phaseBlend(time)
    return [this.start.east + (this.end.east - this.start.east) * blend,
      this.start.south + (this.end.south - this.start.south) * blend]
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
