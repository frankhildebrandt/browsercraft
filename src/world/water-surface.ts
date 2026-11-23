import { blocks } from '../blocks/catalog'
import type { BlockReader, Vec3 } from './grid'
import { CARDINALS, FALLING_WATER, WATER_STRENGTH, isWater, waterHeight, waterStrength } from './water-level'

export function waterCorner(read: BlockReader, x: number, y: number, z: number): number {
  let height = 0
  let weight = 0
  for (let dz = -1; dz <= 0; dz++) {
    for (let dx = -1; dx <= 0; dx++) {
      const id = read(x + dx, y, z + dz)
      if (!isWater(id)) continue
      if (isWater(read(x + dx, y + 1, z + dz))) return 1
      height += waterHeight(id)
      weight++
    }
  }
  return weight ? height / weight : 0
}

export function waterDirection(read: BlockReader, x: number, y: number, z: number, id: number): Vec3 {
  let vx = 0
  let vz = 0
  let splash = 0
  const strength = waterStrength(id)
  for (const [dx, dz] of CARDINALS) {
    const neighbor = read(x + dx, y, z + dz)
    if (!isWater(neighbor)) continue
    const difference = (strength - waterStrength(neighbor)) / (WATER_STRENGTH / 2)
    vx += dx * difference
    vz += dz * difference
    if (neighbor === FALLING_WATER && blocks[read(x + dx, y - 1, z + dz)]?.solid) splash = .45
  }
  const scale = Math.max(1, Math.hypot(vx, vz))
  return [vx / scale, vz / scale, id === FALLING_WATER ? 1 : splash]
}
