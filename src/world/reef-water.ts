import { blocks } from '../blocks/catalog'
import type { BlockReader } from './grid'
import { CARDINALS, isWater } from './water-level'

/** The open space around a submerged reef ornament has the optics of the surrounding water. */
export function floodedReefOrnament(id: number, read: BlockReader, x: number, y: number, z: number) {
  if (!blocks[id]?.aquatic) return false
  const above = read(x, y + 1, z)
  return (isWater(above) || blocks[above]?.aquatic) &&
    CARDINALS.some(([dx, dz]) => isWater(read(x + dx, y, z + dz)))
}
