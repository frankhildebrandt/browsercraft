import { PredictionClock } from 'slop3.js/simulation/prediction'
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
  private readonly clock = new PredictionClock(MAX_PREDICTION)
  private moment: IslandMoment = { time: 78, weatherTime: 0, windTravel: [0, 0] }

  receive(moment: IslandMoment, now: number, reset = false) {
    this.moment = moment
    this.clock.receive(moment.weatherTime, now, reset)
  }

  /** Carry the most recent server moment across the gap between broadcasts. */
  sample(now: number, climate: IslandWeather): IslandMoment {
    const { weatherTime } = this.moment
    return advanceIslandMoment(this.moment, this.clock.sample(now) - weatherTime, climate)
  }
}
