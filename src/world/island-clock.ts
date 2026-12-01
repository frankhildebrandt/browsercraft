import { DAY_LENGTH } from './night-sky'

const minutesPerDay = 24 * 60
const sunrise = 6 * 60
const minutesPerDaylightSecond = minutesPerDay / DAY_LENGTH

/** Convert the island's daylight phase to whole minutes since local midnight. */
export function islandClockMinutes(time: number) {
  return Math.floor((time * minutesPerDaylightSecond + sunrise) % minutesPerDay)
}

/** Recover the daylight phase from the time on a 24-hour clock. */
export function islandDayTime(minutes: number) {
  return ((minutes - sunrise + minutesPerDay) % minutesPerDay) / minutesPerDaylightSecond
}
