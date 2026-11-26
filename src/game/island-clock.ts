import { advanceDaylight } from '../world/night-sky'
import { advanceWind } from '../world/weather'
import type { IslandWeather, WindTravel } from '../world/weather'

export interface IslandMoment { time: number; weatherTime: number; windTravel: WindTravel }

export function advanceIslandMoment({ time, weatherTime, windTravel }: IslandMoment, dt: number, weather: IslandWeather): IslandMoment {
  return { time: advanceDaylight(time, dt), weatherTime: weatherTime + dt,
    windTravel: advanceWind(windTravel, weatherTime, dt, weather) }
}

const MAX_PREDICTION = .1

export class IslandClock {
  private arrival = 0
  private previous = 0
  private moment: IslandMoment = { time: 78, weatherTime: 0, windTravel: [0, 0] }

  receive(moment: IslandMoment, now: number, reset = false) {
    this.moment = moment
    this.arrival = now
    if (reset) this.previous = moment.weatherTime
  }

  /** Carry the most recent server moment across the gap between broadcasts. */
  sample(now: number, climate: IslandWeather): IslandMoment {
    const { weatherTime } = this.moment
    this.previous = Math.max(this.previous, weatherTime + Math.min(MAX_PREDICTION, Math.max(0, now - this.arrival) / 1000))
    return advanceIslandMoment(this.moment, this.previous - weatherTime, climate)
  }
}
