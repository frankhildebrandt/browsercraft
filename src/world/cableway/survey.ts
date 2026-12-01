import { HEIGHT, type Vec3 } from '../grid'
import { trailKey } from '../graded-trail'
import type { Terrain } from '../terrain'

export const horizontal = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2])

/** Share terrain readings and keep stations and towers clear of existing public works. */
export function cablewaySurvey(terrain: Terrain) {
  const structures = terrain.surfacePrefabs.filter(p => !p.design.underground)
  const metro = terrain.metro
  const trail = (x: number, z: number) => terrain.dockTrailAt(Math.floor(x), Math.floor(z))
  const floors = new Map<number, number>()
  const ground = (x: number, z: number) => {
    x = Math.floor(x)
    z = Math.floor(z)
    const key = trailKey(x, z), cached = floors.get(key)
    if (cached !== undefined) return cached
    const y = terrain.surface(x, z)
    floors.set(key, y)
    return y
  }
  const limits = new Map<number, number>()
  const obstacle = (x: number, z: number) => {
    const key = trailKey(x, z), cached = limits.get(key)
    if (cached !== undefined) return cached
    const y = Math.max(ground(x, z), terrain.waterlineAt(x, z), trail(x, z)?.at[1] ?? -Infinity)
    limits.set(key, y)
    return y
  }
  const protectedSite = (x: number, z: number, margin: number) =>
    terrain.dock.reserves(x - margin, x + margin, z - margin, z + margin) ||
    structures.some(p => x + margin >= p.minX && x - margin <= p.maxX && z + margin >= p.minZ && z - margin <= p.maxZ) ||
    metro?.network.stops.some(s => Math.abs(x - s.entrance[0]) <= margin + 6 && Math.abs(z - s.entrance[2]) <= margin + 6) ||
    metro?.reservesSurfaceTree(x, z, margin)
  function clearSite(x: number, z: number, r: number) {
    if (terrain.edgeDistance(x, z) < r + 2 || protectedSite(x, z, r)) return false
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      if (trail(x + dx, z + dz) !== undefined) return false
    }
    return true
  }
  function platform(x: number, z: number): Vec3 | undefined {
    const y = ground(x, z)
    if (y < terrain.waterlineAt(x, z) + 2 || y > HEIGHT - 12) return
    const heights = [[-4, -4], [4, -4], [-4, 4], [4, 4]].map(([dx, dz]) => ground(x + dx, z + dz))
    if (Math.max(...heights) > y + 9 || Math.min(...heights) < y - 16 || !clearSite(x, z, 6)) return
    return [x + .5, y + 1, z + .5]
  }
  return { terrain, ground, obstacle, trail, structures, protectedSite, clearSite, platform }
}
export type CablewaySurvey = ReturnType<typeof cablewaySurvey>
