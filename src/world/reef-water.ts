import { blocks } from '../blocks/catalog'
import type { BlockReader } from './grid'
import { CARDINALS, isWater } from './water-level'

/** Fill the open space around supported partial blocks with the surrounding water. */
export function floodedReefOrnament(id: number, read: BlockReader, x: number, y: number, z: number) {
  if (!blocks[id]?.aquatic) return false
  const above = read(x, y + 1, z)
  return (isWater(above) || blocks[above]?.aquatic === true) &&
    CARDINALS.some(([dx, dz]) => isWater(read(x + dx, y, z + dz)))
}
