import type { Terrain } from '../terrain'
import { areaGap, distanceTo, METRO_RAMP_RUN, trackBounds } from './grades'
import { transferAreas } from './interchange'
import type { MetroCrossing, MetroLine, MetroStop } from './network'
import { stationFootprint, WIDE_METRO_PLATFORM_END, WIDE_METRO_TRACKS } from './network'
import { railMode } from './open-rail-mode'
import { protectedGradeLimit } from './transfer-grades'
import { metroWalkingRoutes } from './trail-stations'

const clearance = 9

function platformArea(stop: MetroStop, margin: number): MetroCrossing {
  const end = WIDE_METRO_PLATFORM_END + margin
  return stationFootprint(stop, -end, end, -5, WIDE_METRO_TRACKS + 5)
}

/** Place the complete station roof under the hillside and keep both street and platform landings. */
function shallowHeight(terrain: Terrain, stop: MetroStop, area: MetroCrossing) {
  let height = stop.entrance[1] - clearance
  for (let x = area[0]; x <= area[2]; x++) for (let z = area[1]; z <= area[3]; z++) {
    height = Math.min(height, terrain.surface(x, z) - clearance)
  }
  return height
}

/** Choose flat station elevations together so the approaches can grade into every neighboring stop. */
export function raiseShallowStations(terrain: Terrain, lines: MetroLine[], stops: readonly MetroStop[], seed: number) {
  const concourses = transferAreas(stops)
  const walkingRoutes = metroWalkingRoutes(terrain)
  const tracks = lines.map(trackBounds)
  for (const line of lines) {
    if (railMode(seed, line.id) === 'underground') continue
    const surface = [...(line.surfaceStations ?? [])]
    if (line.surface) surface.push(line.surface)
    const stations = stops.filter(stop => stop.line === line.id).map(stop => {
      const area = platformArea(stop, 2), floor = stop.rail[1]
      if (!stop.wide || !stop.oppositeRail || stop.transfer || stop.surface || stop.straightStairs) return { stop, area, height: floor }
      let height = shallowHeight(terrain, stop, platformArea(stop, 1))
      const lower = (ceiling: number, distance: number) => {
        height = Math.min(height, Math.floor(ceiling + distance / METRO_RAMP_RUN))
      }
      const protect = (fixed: MetroCrossing, margin = 0) => {
        height = Math.min(height, Math.floor(protectedGradeLimit(line, area, fixed, margin)))
      }
      for (const concourse of concourses) protect(concourse)
      for (const crossing of line.crossings ?? []) protect(crossing)
      for (const fixed of surface) lower(fixed.height, areaGap(area, fixed.area))
      for (const other of lines) if (other !== line) {
        for (const track of tracks[other.id]) protect(track, 12)
      }
      for (const prefab of terrain.surfacePrefabs) {
        lower(prefab.minY - clearance, areaGap(area, [prefab.minX, prefab.minZ, prefab.maxX, prefab.maxZ], 5))
      }
      for (const route of walkingRoutes) for (const [x, y, z] of route) {
        lower(y - clearance, Math.max(0, distanceTo(area, x, z) - 7))
      }
      return { stop, area, height: Math.max(floor, height) }
    })
    // Rectangular station footprints have zero grade. Propagate short limits through contiguous platforms.
    for (let pass = 1; pass < stations.length; pass++) {
      let changed = false
      for (const station of stations) for (const other of stations) {
        const limit = Math.max(station.stop.rail[1], Math.floor(other.height + areaGap(station.area, other.area) / METRO_RAMP_RUN))
        if (station.height <= limit) continue
        station.height = limit
        changed = true
      }
      if (!changed) break
    }
    for (const { stop, area, height } of stations) {
      if (height <= stop.rail[1]) continue
      ;(line.mountain ??= []).push({ area, height })
      stop.rail[1] = stop.oppositeRail![1] = height
      stop.platform[1] = height + 1
    }
  }
}
