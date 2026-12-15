import { HEIGHT } from '../grid'
import type { Terrain } from '../terrain'
import { inStarterClearing } from './clearing'
import type { MetroCrossing, MetroStop, RailPoint } from './network'
import { stationFootprint, surfaceStationCell, SURFACE_PLATFORM_END, WIDE_METRO_PLATFORM_END, WIDE_METRO_TRACKS } from './network'

type SurfaceStop = Pick<MetroStop, 'axis' | 'side' | 'rail' | 'trail'>

const middle = WIDE_METRO_TRACKS / 2
export const overlaps = ([x, z, tx, tz]: MetroCrossing, [a, b, c, d]: MetroCrossing, margin = 0) =>
  x <= c + margin && tx >= a - margin && z <= d + margin && tz >= b - margin

export function prefabOn(terrain: Terrain, area: MetroCrossing, margin = 0) {
  const [x, z, tx, tz] = area
  const reach = Math.max(tx - x, tz - z) / 2 + margin
  for (const p of terrain.nearbySurfacePrefabs((x + tx) / 2, (z + tz) / 2, reach)) {
    if (overlaps(area, [p.minX, p.minZ, p.maxX, p.maxZ], margin)) return true
  }
  return false
}

export function surfaceSite(terrain: Terrain, stop: SurfaceStop, end: number) {
  const direction = Math.sign(end)
  const [x, , z] = surfaceStationCell(stop, end, 0, middle)
  const [nx, , nz] = surfaceStationCell(stop, end + direction, 0, middle)
  const floor = stop.trail ? terrain.dockTrailAt(x, z)?.at[1] : terrain.surface(nx, nz)
  if (floor === undefined || floor >= HEIGHT - 8) return
  const station = stationFootprint(stop)
  const access = stationFootprint(stop, direction * WIDE_METRO_PLATFORM_END, end + direction, middle - 2, middle + 2)
  for (const box of [station, access]) {
    const [a, b, c, d] = box
    if (inStarterClearing(terrain, a, b, c, d)) return
    if (terrain.edgeDistance(a, b) < 2 || terrain.edgeDistance(c, d) < 2 || terrain.dock.reserves(a, c, b, d)) return
    if (prefabOn(terrain, box, 1)) return
  }
  const safe = (along: number, across: number, clearance: number, joinsPath: boolean) => {
    const [px, , pz] = surfaceStationCell(stop, along, floor, across)
    const ground = terrain.surface(px, pz)
    if (ground <= terrain.waterlineAt(px, pz) || floor - ground > 10 || ground - floor > clearance ||
      terrain.forbiddenPrefabGround(px, pz, ground)) return false
    const trail = terrain.dockTrailAt(px, pz)
    return trail === undefined || !!trail && joinsPath && trail.at[1] === floor && !trail.work && trail.stair === undefined
  }
  const joinsPath = (u: number, v: number) => u * direction >= WIDE_METRO_PLATFORM_END && Math.abs(v - middle) <= 2
  for (const u of [-SURFACE_PLATFORM_END, -10, 0, 10, SURFACE_PLATFORM_END]) {
    for (const v of [-3, 0, middle, WIDE_METRO_TRACKS, WIDE_METRO_TRACKS + 3]) {
      if (!safe(u, v, 5, joinsPath(u, v))) return
    }
  }
  for (let u = -SURFACE_PLATFORM_END; u <= SURFACE_PLATFORM_END; u++) {
    for (let v = -4; v <= WIDE_METRO_TRACKS + 4; v++) {
      if (!safe(u, v, 5, joinsPath(u, v))) return
    }
  }
  for (let u = WIDE_METRO_PLATFORM_END + 1; u <= Math.abs(end); u++) {
    for (let v = middle - 2; v <= middle + 2; v++) if (!safe(u * direction, v, 2, true)) return
  }
  if (!stop.trail) {
    for (let v = middle - 1; v <= middle + 1; v++) {
      const [px, , pz] = surfaceStationCell(stop, end + direction, floor, v)
      if (Math.abs(terrain.surface(px, pz) - floor) > 1 || !safe(end + direction, v, 1, true)) return
    }
  }
  return { area: station, height: floor, entrance: [x + .5, floor + 1, z + .5] as const }
}

/** Find land wide enough for a level outdoor platform before fixing a corridor alignment. */
export function* surfacePlatforms(terrain: Terrain, points: Iterable<RailPoint>, axis: 0 | 1, side: -1 | 1) {
  for (const point of points) {
    const stop: SurfaceStop = { axis, side, rail: [point[0] + .5, 0, point[1] + .5] }
    if ([24, -24].some(end => surfaceSite(terrain, stop, end))) yield point
  }
}
