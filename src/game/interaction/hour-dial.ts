import type { Vec3 } from '../../world/grid'
import { islandClockMinutes } from '../../world/island-clock'
import { DAY_LENGTH } from '../../world/night-sky'
import { skyExposure } from '../../world/skylight'
import type { Session } from '../session'

/** Read the island's solar time when daylight reaches the engraved plate. */
export function readHourDial({ time, weather, weatherTime, world }: Session, [x, y, z]: Vec3) {
  if (time >= DAY_LENGTH / 2) return 'Bei Nacht wirft der Stift keinen Sonnenschatten.'
  const { cloud, fog } = weather.sample(weatherTime, time)
  if (fog >= .6) return 'Im Nebel verschwimmen die Stundenstriche.'
  if (cloud >= .75) return 'Die Wolken verdecken die Sonne.'
  if (skyExposure(world.skyColumn(x, z), y + 1) < .5) return 'Die Stundentafel liegt im Schatten.'
  const minutes = islandClockMinutes(time)
  const hh = String(Math.floor(minutes / 60)).padStart(2, '0')
  const mm = String(minutes % 60).padStart(2, '0')
  return `Der Schatten zeigt ${hh}:${mm} Uhr Inselzeit.`
}
