import { blocks } from '../blocks/catalog'
import { UNKNOWN } from './grid'
import type { BlockReader } from './grid'
import { skyExposure, waterDaylight } from './skylight'
import type { SkyColumn } from './skylight'
import { CARDINALS } from './water-level'

export const CAVE_LIGHT_REACH = 5
export type ReadSkyColumn = (x: number, z: number) => SkyColumn

const openToLight = (id: number) => id !== UNKNOWN && !blocks[id]?.occludes

/** Admit diffuse daylight through nearby openings along unobstructed voxel rows. */
export function caveDaylight(read: BlockReader, column: ReadSkyColumn, x: number, y: number, z: number) {
  const cellY = Math.floor(y)
  if (!openToLight(read(x, cellY, z))) return 0
  const transmission = waterDaylight(column(x, z).water - y)
  if (!transmission) return 0

  let light = 0
  for (const [dx, dz] of CARDINALS) {
    for (let distance = 1; distance <= CAVE_LIGHT_REACH; distance++) {
      const nx = x + dx * distance, nz = z + dz * distance
      if (!openToLight(read(nx, cellY, nz))) break
      const daylight = skyExposure(column(nx, nz), y)
      if (!daylight) continue
      const fade = (1 - distance / (CAVE_LIGHT_REACH + 1)) ** 2
      light = Math.max(light, daylight * fade * .55)
      break
    }
  }
  return light * transmission
}
