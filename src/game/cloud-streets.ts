import { HEIGHT, type Vec3 } from '../world/grid'
import { hashAt } from '../world/noise'
import type { WeatherFrame } from '../world/weather'
import { smooth } from './voyage-camera'

export const STREET_HALF_LENGTH = 270
export const STREET_HALF_WIDTH = 47

export interface CloudStreet {
  x: number
  z: number
  ceiling: number
  east: number
  south: number
  strength: number
}

/** The same local rows drive lift and the visible clouds. Anchor them locally as the wind turns. */
export function cloudStreets([x, , z]: Vec3, seed: number, weather: WeatherFrame, heating: number,
  tile: number, groundAt: (x: number, z: number) => number | undefined) {
  const wind = Math.hypot(weather.east, weather.south)
  const strength = heating * smooth((wind - .14) / .11) * smooth((weather.cloud - .16) / .18) * smooth((.85 - weather.cloud) / .22)
  if (strength <= .01) return []
  const east = weather.east / wind, south = weather.south / wind
  const tileX = Math.round(x / tile), tileZ = Math.round(z / tile)
  const streets: CloudStreet[] = []
  for (let tz = tileZ - 1; tz <= tileZ + 1; tz++) for (let tx = tileX - 1; tx <= tileX + 1; tx++) {
    for (let row = 0; row < 2; row++) {
      const key = 142 + row * 8
      const cx = Math.floor(tile * (tx + .56 * (hashAt(tx, key, tz, seed) - .5)))
      const cz = Math.floor(tile * (tz + .54 * (hashAt(tx, key + 1, tz, seed) - .5)))
      const ground = groundAt(cx, cz)
      if (ground === undefined) continue
      const tier = hashAt(tx, key + 3, tz, seed)
      const preferred = row === 0 ? ground + 155 : tier < .57 ? 560 + tier * 240 : 1000
      const ceiling = Math.min(HEIGHT - 16, Math.max(ground + 96, preferred))
      streets.push({ x: cx, z: cz, ceiling, east, south, strength: strength * (4.4 + hashAt(tx, key + 2, tz, seed) * 2.2) })
    }
  }
  return streets
}

export function streetLift(street: CloudStreet, [x, y, z]: Vec3) {
  const dx = x - street.x, dz = z - street.z
  const along = dx * street.east + dz * street.south
  const across = dz * street.east - dx * street.south
  const height = street.ceiling - y
  return street.strength * smooth((STREET_HALF_WIDTH - Math.abs(across)) / 32)
    * smooth((STREET_HALF_LENGTH - Math.abs(along)) / 75) * smooth(height / 26) * smooth((145 - height) / 55)
}
