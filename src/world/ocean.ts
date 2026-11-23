import { Block } from './block-ids'
import { HEIGHT, MIN_Y } from './grid'
import { WATER_SURFACE_OFFSET } from './water-level'

export const WATERLINE = 30
export const OCEAN_SURFACE = WATERLINE + WATER_SURFACE_OFFSET
export const OCEAN_FLOOR = 12

function smooth(low: number, high: number, value: number) {
  const t = Math.max(0, Math.min(1, (value - low) / (high - low)))
  return t * t * (3 - 2 * t)
}

const blend = (a: number, b: number, t: number) => a + (b - a) * t

export function islandCoastHeight(distance: number, inland: number) {
  const shelf = blend(OCEAN_FLOOR, WATERLINE + 2, smooth(-12, 10, distance))
  return blend(shelf, inland, smooth(10, 30, distance))
}

export function deepOceanFloor(distance: number, edge: number) {
  const depth = Math.max(smooth(17, 56, -distance), 1 - smooth(2, 16, edge))
  return Math.floor(blend(OCEAN_FLOOR, MIN_Y, depth))
}

export function islandSeabed(distance: number, edge: number, shelf: number, bank: number) {
  const floor = deepOceanFloor(distance, edge)
  if (shelf <= 0) return floor
  const shelfFloor = blend(MIN_Y, bank, shelf)
  const boundary = blend(MIN_Y, OCEAN_FLOOR, smooth(2, 16, edge))
  return Math.floor(Math.min(boundary, Math.max(floor, shelfFloor)))
}

/** Exterior columns are a constant ocean profile and never consume chunk storage. */
export function oceanBlock(y: number): number {
  if (y <= MIN_Y || y >= HEIGHT) return Block.Base
  return y <= WATERLINE ? Block.Water : Block.Air
}
