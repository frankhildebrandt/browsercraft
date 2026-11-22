import { Block } from './blocks'
import { HEIGHT, MAX, MIN, WIDTH } from './grid'
import { noise } from './noise'

export const WATERLINE = 30
export const OCEAN_FLOOR = 12
const COAST_BELT = 48
const CORNER_ROUNDING = 35

function smooth(low: number, high: number, value: number) {
  const t = Math.max(0, Math.min(1, (value - low) / (high - low)))
  return t * t * (3 - 2 * t)
}

const blend = (a: number, b: number, t: number) => a + (b - a) * t

export const edgeDistance = (x: number, z: number) => Math.min(x - MIN, MAX - x, z - MIN, MAX - z)

function coastalDistance(x: number, z: number, seed: number) {
  const flatRadius = WIDTH / 2 - CORNER_ROUNDING
  const dx = Math.abs(x + .5) - flatRadius
  const dz = Math.abs(z + .5) - flatRadius
  const inward = CORNER_ROUNDING - Math.hypot(Math.max(0, dx), Math.max(0, dz)) - Math.min(0, Math.max(dx, dz))
  const bay = (noise(x / 31, z / 31, seed + 31) - .5) * 14
  const inlet = (noise(x / 11, z / 11, seed + 32) - .5) * 3.5
  return inward + (bay + inlet) * smooth(0, 13, edgeDistance(x, z))
}

export function coastHeight(x: number, z: number, inland: number, seed: number) {
  const edge = edgeDistance(x, z)
  if (edge < 2) return OCEAN_FLOOR
  if (edge >= COAST_BELT) return inland
  const coast = coastalDistance(x, z, seed)
  const shelf = blend(OCEAN_FLOOR, WATERLINE + 2, smooth(3, 19, coast))
  const interior = Math.max(smooth(19, 38, coast), smooth(37, COAST_BELT, edge))
  return blend(shelf, inland, interior)
}

export function isCoastalSand(x: number, z: number, height: number, seed: number) {
  return height <= WATERLINE + 3 && edgeDistance(x, z) < COAST_BELT && coastalDistance(x, z, seed) < 25
}

/** Exterior columns are a constant ocean profile and never consume chunk storage. */
export function oceanBlock(y: number): number {
  if (y <= 0 || y >= HEIGHT) return Block.Base
  if (y < OCEAN_FLOOR) return Block.Stone
  if (y === OCEAN_FLOOR) return Block.Sand
  return y <= WATERLINE ? Block.Water : Block.Air
}
