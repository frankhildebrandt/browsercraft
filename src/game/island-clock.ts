import { DAY_LENGTH } from '../world/night-sky'
import { advanceWind } from '../world/weather'
import type { IslandWeather, WindTravel } from '../world/weather'

export interface IslandMoment { time: number; weatherTime: number; windTravel: WindTravel }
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
    const { time, weatherTime, windTravel } = this.moment
    this.previous = Math.max(this.previous, weatherTime + Math.min(MAX_PREDICTION, Math.max(0, now - this.arrival) / 1000))
    const ahead = this.previous - weatherTime
    return { time: (time + ahead) % DAY_LENGTH, weatherTime: this.previous,
      windTravel: advanceWind(windTravel, weatherTime, ahead, climate) }
  }
}
