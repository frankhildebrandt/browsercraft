import { CoastalProfile } from 'slop3.js/terrain/coast'
import { Block } from './block-ids'
import { HEIGHT, MIN_Y } from './grid'
import { WATER_SURFACE_OFFSET } from './water-level'

export const WATERLINE = 30
export const OCEAN_SURFACE = WATERLINE + WATER_SURFACE_OFFSET
export const OCEAN_FLOOR = 12

export const shore = new CoastalProfile(WATERLINE, OCEAN_FLOOR, MIN_Y)

/** Exterior columns are a constant ocean profile and never consume chunk storage. */
export function oceanBlock(y: number): number {
  if (y <= MIN_Y || y >= HEIGHT) return Block.Base
  return y <= WATERLINE ? Block.Water : Block.Air
}
