import { Block } from './block-ids'
import type { BlockReader } from './grid'
import { WATERLINE } from './ocean'
import { FALLING_WATER, RIVER_WATER, isWater, waterHeight } from './water-level'

/** Keep the sea surface level where a shared mesh vertex touches a bank, roof or obstruction. */
export function openSwellCorner(read: BlockReader, x: number, z: number) {
  for (let dz = -1; dz <= 0; dz++) {
    for (let dx = -1; dx <= 0; dx++) {
      const bx = x + dx, bz = z + dz
      if (waterHeight(read(bx, WATERLINE, bz)) < 1 || !isWater(read(bx, WATERLINE - 1, bz)) ||
        read(bx, WATERLINE + 1, bz) !== Block.Air || read(bx, WATERLINE + 2, bz) !== Block.Air) return false
    }
  }
  return true
}

export function waterCorner(read: BlockReader, x: number, y: number, z: number): number {
  let height = 0
  let weight = 0
  let falling = false
  for (let dz = -1; dz <= 0; dz++) {
    for (let dx = -1; dx <= 0; dx++) {
      const id = read(x + dx, y, z + dz)
      if (!isWater(id)) continue
      if (isWater(read(x + dx, y + 1, z + dz))) return 1
      falling ||= id === FALLING_WATER
      height += waterHeight(id)
      weight++
    }
  }
  if (weight > 0 && weight < 4 && !falling && spillsIntoLowerSurface(read, x, y, z)) return 0
  return weight ? height / weight : 0
}

/** Join two exposed levels only when the upper surface has liquid support. */
function spillsIntoLowerSurface(read: BlockReader, x: number, y: number, z: number) {
  for (let dz = -1; dz <= 0; dz++) for (let dx = -1; dx <= 0; dx++) {
    const bx = x + dx, bz = z + dz
    const upper = read(bx, y, bz)
    if (!isWater(upper) || !isWater(read(bx, y - 1, bz))) continue
    const nx = x - 1 - dx, nz = z - 1 - dz
    if ((read(nx, y, bz) === Block.Air && isWater(read(nx, y - 1, bz))) ||
      (read(bx, y, nz) === Block.Air && isWater(read(bx, y - 1, nz)))) return true
  }
  return false
}

/** Match the triangles used for the water surface, including ramps between layers. */
export function waterSurfaceAt(read: BlockReader, x: number, y: number, z: number) {
  const bx = Math.floor(x), bz = Math.floor(z)
  const dx = x - bx, dz = z - bz
  const north = waterCorner(read, bx, y, bz)
  const west = waterCorner(read, bx, y, bz + 1)
  const east = waterCorner(read, bx + 1, y, bz)
  const south = waterCorner(read, bx + 1, y, bz + 1)
  if (!north || !west || !east || !south) {
    const center = waterHeight(read(bx, y, bz))
    if (dz <= dx && dz <= 1 - dx) return rampHeight(north, east, center, dx, dz)
    if (1 - dz <= dx && 1 - dz <= 1 - dx) return rampHeight(west, south, center, dx, 1 - dz)
    if (dx < .5) return rampHeight(north, west, center, dz, dx)
    return rampHeight(east, south, center, dz, 1 - dx)
  }
  if (dx + dz <= 1) {
    if (north === west && west === east) return north
    return north * (1 - dx - dz) + east * dx + west * dz
  }
  if (south === west && west === east) return south
  return south * (dx + dz - 1) + east * (1 - dz) + west * (1 - dx)
}

function rampHeight(first: number, second: number, center: number, along: number, inward: number) {
  return first * (1 - along - inward) + second * (along - inward) + center * (2 * inward)
}

/** Show still river water that stands below more of itself as a fall, although nothing in it moves. */
export const fallingRivers = (read: BlockReader): BlockReader => (x, y, z) => {
  const id = read(x, y, z)
  return id === RIVER_WATER && read(x, y + 1, z) === RIVER_WATER ? FALLING_WATER : id
}
