import { Block } from './block-ids'

export const WATER_SURFACE_OFFSET = 1
export const WATER_STRENGTH = 64
/** Generated river water lives in the chunk data and does not enter the finite solver. */
export const RIVER_WATER = 118
export const FALLING_WATER = 128
const FLOW_OFFSET = 16

export const CARDINALS = [[-1, 0], [1, 0], [0, -1], [0, 1]] as const
export const MESH_NEIGHBORS = [...CARDINALS, [-1, -1], [1, -1], [-1, 1], [1, 1]] as const

export const isFlow = (id: number) => id === FALLING_WATER || (id > FLOW_OFFSET && id <= FLOW_OFFSET + WATER_STRENGTH)
export const isWater = (id: number) => id === Block.Water || id === RIVER_WATER || isFlow(id)
export const waterStrength = (id: number) =>
  id === Block.Water || id === RIVER_WATER || id === FALLING_WATER ? WATER_STRENGTH : isFlow(id) ? id - FLOW_OFFSET : 0

export const mobileWaterStrength = (id: number) => id === RIVER_WATER ? 0 : waterStrength(id)

export const flowingWater = (strength: number) => strength > 0 ? FLOW_OFFSET + strength : Block.Air
export const waterHeight = (id: number) => waterStrength(id) / WATER_STRENGTH * WATER_SURFACE_OFFSET
