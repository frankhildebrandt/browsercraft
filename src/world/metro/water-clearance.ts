import type { Terrain } from '../terrain'
import type { MetroCrossing } from './network'

export const METRO_WATER_TUNNEL_COVER = 9
export const METRO_WATER_BRIDGE_CLEARANCE = 7

/** Leave natural ground above the entire tunnel roof in flooded columns. */
export function wetTunnelCeiling(terrain: Terrain, [minX, minZ, maxX, maxZ]: MetroCrossing) {
  let ceiling = Infinity
  for (let z = minZ; z <= maxZ; z++) for (let x = minX; x <= maxX; x++) {
    const ground = terrain.surface(x, z)
    if (ground < terrain.waterlineAt(x, z)) ceiling = Math.min(ceiling, ground - METRO_WATER_TUNNEL_COVER)
  }
  return ceiling
}
