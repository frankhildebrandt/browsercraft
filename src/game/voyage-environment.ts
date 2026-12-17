import { advanceDaylight, DAY_LENGTH } from '../world/night-sky'
import { blendWeather } from '../world/weather'
import type { WeatherFrame } from '../world/weather'
import type { IslandMoment } from './island-clock'
import type { Voyage } from './voyage'
import { smooth } from 'slop3.js/animation/interpolation'

export type VoyageClock = Pick<Voyage, 'departureEnvironment' | 'departureWeather' | 'seconds' | 'phase'>

/**
 * Carry the departure island's sky across the sea and ease daylight and weather into the destination's on approach.
 * Effect clocks never blend: both islands run unrelated clocks, so mixing them would fast-forward clouds, rain and
 * wind. They switch once to the destination's clocks at the arrival rebase, which happens inside the sea mist.
 */
export function voyageEnvironment(voyage: VoyageClock, arrivalProgress: number, scene: IslandMoment,
  destinationWeather: () => WeatherFrame): { weather: WeatherFrame; environment: IslandMoment } {
  const { departureEnvironment: source, departureWeather, seconds } = voyage
  const blend = smooth(arrivalProgress)
  const sourceTime = advanceDaylight(source.time, seconds)
  const daylightShift = (scene.time - sourceTime + DAY_LENGTH * 1.5) % DAY_LENGTH - DAY_LENGTH / 2
  const time = (sourceTime + daylightShift * blend + DAY_LENGTH) % DAY_LENGTH
  const weather = blend ? blendWeather(departureWeather, destinationWeather(), blend) : departureWeather
  if (voyage.phase === 'arrival') return { weather, environment: { ...scene, time } }
  const [east, south] = source.windTravel
  return { weather, environment: { time, weatherTime: source.weatherTime + seconds,
    windTravel: [east + departureWeather.east * seconds, south + departureWeather.south * seconds] } }
}
