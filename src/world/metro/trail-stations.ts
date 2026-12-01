import type { Vec3 } from '../grid'
import type { Terrain } from '../terrain'
import { METRO_SHAFT_SHIFT, WIDE_METRO_SHAFT, type RailPoint } from './network'

export interface TrailStation {
  at: Vec3
  name?: string
  trail: string
}

export function metroWalkingRoutes(terrain: Terrain) {
  return [...terrain.accessRoutes.map(route => route.path),
    ...terrain.hikingTrails.flatMap(trail => [trail.ascent, trail.hutApproach, trail.dockApproach ?? []])]
}

/** Sample flat parts of built paths, retaining their actual floor elevations. */
export function trailStations(terrain: Terrain) {
  const sites = new Map<string, TrailStation>()
  const seen = new Set<string>()
  const routes = [...terrain.accessRoutes, ...terrain.hikingTrails.flatMap(trail => trail.dockApproach
    ? [{ path: trail.dockApproach, name: 'Gipfelweg' }] : [])]
  for (const { path, name } of routes) for (const [x, , z] of path) {
    const key = `${x},${z}`
    if (seen.has(key)) continue
    seen.add(key)
    const cell = terrain.dockTrailAt(x, z)
    if (!cell || cell.stair !== undefined || cell.work || cell.at[1] <= terrain.waterlineAt(x, z) + 2) continue
    const [ex, , ez] = path.at(-1)!
    const destination = Math.hypot(ex - x, ez - z) < 48 ? name : undefined
    sites.set(key, { at: cell.at, name: destination, trail: name })
  }
  return [...sites.values()]
}

export function stationUnderTrail({ at: [x, , z] }: TrailStation, axis: 0 | 1, side: -1 | 1, setback = 0): RailPoint {
  const along = 11 + METRO_SHAFT_SHIFT + setback, across = (WIDE_METRO_SHAFT + 2) * side
  return axis === 0 ? [x - along, z - across] : [x - across, z - along]
}
