import { METRO_CLEARING_GENERATOR_VERSION } from '../grid'
import type { Terrain } from '../terrain'

// Keep the starting ground, the coal seam and the ore pocket accessible from above.
const radius = 7
// The tallest shell extends six blocks above the rail. Its roof must end below the ore at depth five.
export const CLEARING_TUNNEL_COVER = 5 + 6 + 1

export function inStarterClearing(terrain: Terrain, x: number, z: number, maxX = x, maxZ = z) {
  return terrain.version >= METRO_CLEARING_GENERATOR_VERSION &&
    x <= radius && maxX >= -radius && z <= radius && maxZ >= -radius
}
