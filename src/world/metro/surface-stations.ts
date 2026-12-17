import { METRO_COVERAGE_GENERATOR_VERSION, METRO_RIGHT_OF_WAY_GENERATOR_VERSION, PREFAB_DISTRIBUTION_GENERATOR_VERSION } from '../grid'
import { clearsMetroEntrances } from './station-access'
import type { Terrain } from '../terrain'
import { planDockAccess } from './dock-access'
import { CROSSING_SEPARATION, distanceTo, METRO_RAMP_RUN, railHeight, trackBounds } from './grades'
import type { MetroCrossing, MetroLine, MetroStop, RailPoint } from './network'
import { stationFootprint, surfaceStationCell, SURFACE_PLATFORM_END, WIDE_METRO_PLATFORM_END, WIDE_METRO_TRACKS } from './network'
import { METRO_STATION_GRADE_MARGIN } from './rail-survey'
import { prefabGradeLimit } from './prefab-clearance'
import { overlaps, surfaceSite } from './surface-site'
import { railTrailLevels, TRAIL_VIADUCT_CLEARANCE } from './trail-clearance'

const corridorEnd = SURFACE_PLATFORM_END + 2

/** Keep the raised approaches on terrain until they reach the existing tunnel level. */
function dryApproaches(terrain: Terrain, areas: readonly MetroCrossing[], station: MetroCrossing, height: number, base: number) {
  const reach = (height - base) * METRO_RAMP_RUN
  for (const [x, z, tx, tz] of areas) {
    if (!overlaps([x, z, tx, tz], station, reach)) continue
    const axis = x === tx ? 1 : 0
    const start = Math.max(axis === 0 ? x : z, station[axis] - reach)
    const end = Math.min(axis === 0 ? tx : tz, station[axis + 2] + reach)
    for (let u = start; u <= end; u += 8) {
      const [px, pz] = axis === 0 ? [u, z] : [x, u]
      const rail = height - distanceTo(station, px, pz) / METRO_RAMP_RUN
      if (rail <= base) continue
      const ground = terrain.surface(px, pz)
      const water = terrain.waterlineAt(px, pz)
      if (rail > ground + 16 || ground <= water && rail + 6 > water) return false
    }
  }
  return true
}

function nearbyStationTracks(tracks: readonly MetroCrossing[], area: MetroCrossing) {
  const margin = METRO_STATION_GRADE_MARGIN
  return tracks.filter(track => overlaps(track, area, margin)).map((track): MetroCrossing =>
    [Math.max(track[0], area[0] - margin), Math.max(track[1], area[1] - margin),
      Math.min(track[2], area[2] + margin), Math.min(track[3], area[3] + margin)])
}

/** Let an approach find its way to the platform around the level tracks. */
export function surfaceDockTrackClearance(terrain: Terrain, line: MetroLine, stop: MetroStop) {
  if (terrain.version < METRO_RIGHT_OF_WAY_GENERATOR_VERSION || !stop.surface) return
  const tracks = nearbyStationTracks(trackBounds(line), stationFootprint(stop))
  return (x: number, z: number) => tracks.every(track => distanceTo(track, x, z) > 2)
}

/** An outdoor platform sets the level of its nearby track and keeps the entrance between the tracks. */
function clearStationTracks(terrain: Terrain, tracks: readonly MetroCrossing[], stop: MetroStop, area: MetroCrossing,
  end: number, height: number) {
  const side = Math.sign(end), middle = WIDE_METRO_TRACKS / 2
  const access = stationFootprint(stop, WIDE_METRO_PLATFORM_END * side, end + side, middle - 2, middle + 2)
  return !tracks.some(track => overlaps(track, access, 2)) && nearbyStationTracks(tracks, area).every(span =>
    railTrailLevels(terrain, span).floor + TRAIL_VIADUCT_CLEARANCE <= height)
}

/** The train needs straight track beyond both ends of each platform edge. */
export function throughTracks(line: MetroLine, stop: MetroStop, ends: readonly number[] = [-corridorEnd, corridorEnd]) {
  const paths = [line.track, line.reverse?.track ?? []]
  return [0, WIDE_METRO_TRACKS].every(across => {
    const point = (along: number): RailPoint => {
      const [x, , z] = surfaceStationCell(stop, along, 0, across)
      return [x, z]
    }
    return ends.every(end => {
      const a = point(0), b = point(end)
      return paths.some(path => path.slice(1).some((to, i) => {
        const from = path[i], axis = stop.axis, other = 1 - axis
        return from[other] === a[other] && to[other] === a[other] &&
          Math.min(from[axis], to[axis]) <= Math.min(a[axis], b[axis]) &&
          Math.max(from[axis], to[axis]) >= Math.max(a[axis], b[axis])
      }))
    })
  })
}

/** Put a stop at grade only when its platform and access fit without moving neighboring stops. */
export function trySurfaceStation(terrain: Terrain, lines: readonly MetroLine[], stops: readonly MetroStop[], stop: MetroStop,
  reuseOverland?: true, surfaceDock = false) {
  if (!stop.wide || !stop.oppositeRail || (stop.hub && !surfaceDock) || stop.transfer) return false
  const line = lines[stop.line]
  if (stop.rail[1] !== line.height || !throughTracks(line, stop)) return false
  const corridors = lines.map(trackBounds)
  const ends = stop.trail ? [18 + (stop.trailApproach ?? 0)] : [24, -24, 28, -28, 32, -32]
  for (const end of ends) {
    const site = surfaceSite(terrain, stop, end)
    if (!site || site.height < line.height) continue
    const { area, height, entrance } = site
    if (terrain.version >= METRO_RIGHT_OF_WAY_GENERATOR_VERSION &&
      !clearStationTracks(terrain, corridors[line.id], stop, area, end, height)) continue
    if (terrain.version >= METRO_COVERAGE_GENERATOR_VERSION && !clearsMetroEntrances(entrance, stops, stop)) continue
    const reach = (height - line.height) * METRO_RAMP_RUN + 8
    const crossingReach = reach + (terrain.version >= METRO_COVERAGE_GENERATOR_VERSION ? line.id * CROSSING_SEPARATION * METRO_RAMP_RUN : 0)
    if (line.crossings?.some(box => overlaps(box, area, crossingReach)) ||
      corridors.some((boxes, id) => id !== line.id && boxes.some(box => overlaps(box, area, id < line.id ? reach : 16)))) continue
    if (stops.some(other => other !== stop && other.line === stop.line &&
        [other.rail, other.oppositeRail ?? other.rail].some(([x, , z]) =>
          distanceTo(area, Math.floor(x), Math.floor(z)) < reach + SURFACE_PLATFORM_END))) continue
    const endsOfRails = [-SURFACE_PLATFORM_END, 0, SURFACE_PLATFORM_END].flatMap(u =>
      [0, WIDE_METRO_TRACKS].map(v => surfaceStationCell(stop, u, height, v)))
    const replaces = reuseOverland && line.surface && overlaps(area, line.surface.area)
    const grade = replaces ? { ...line, surface: undefined } : line
    if (endsOfRails.some(([x, , z]) => railHeight(grade, x, z) > height)) continue
    if (!dryApproaches(terrain, corridors[line.id], area, height, line.height)) continue
    if (terrain.version >= PREFAB_DISTRIBUTION_GENERATOR_VERSION &&
      height > prefabGradeLimit(terrain, area, corridors[line.id])) continue
    if (stop.hub) {
      const candidate: MetroStop = { ...stop, surface: true, entrance: [...entrance] }
      if (!planDockAccess(terrain, candidate, stops.filter(other => other !== stop),
        surfaceDockTrackClearance(terrain, line, candidate))) continue
    }
    if (replaces) delete line.surface
    ;(line.surfaceStations ??= []).push({ area, height })
    stop.surface = true
    delete stop.straightStairs
    delete stop.enclosedStairs
    stop.rail[1] = stop.oppositeRail[1] = height
    stop.platform[1] = height + 1
    stop.entrance = [...entrance]
    return true
  }
  return false
}
