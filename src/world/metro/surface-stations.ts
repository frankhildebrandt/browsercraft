import { HEIGHT } from '../grid'
import type { Terrain } from '../terrain'
import { distanceTo, METRO_RAMP_RUN, railHeight } from './grades'
import type { MetroCrossing, MetroLine, MetroStop, RailPoint } from './network'
import { surfaceStationCell, SURFACE_PLATFORM_END, WIDE_METRO_PLATFORM_END, WIDE_METRO_TRACKS } from './network'

const middle = WIDE_METRO_TRACKS / 2
const corridorEnd = SURFACE_PLATFORM_END + 2
const footprint = (stop: MetroStop, start: number, end: number, left: number, right: number): MetroCrossing => {
  const [x, , z] = surfaceStationCell(stop, start, 0, left)
  const [tx, , tz] = surfaceStationCell(stop, end, 0, right)
  return [Math.min(x, tx), Math.min(z, tz), Math.max(x, tx), Math.max(z, tz)]
}

const overlaps = ([x, z, tx, tz]: MetroCrossing, [a, b, c, d]: MetroCrossing, margin = 0) =>
  x <= c + margin && tx >= a - margin && z <= d + margin && tz >= b - margin

function trackBoxes({ track, reverse }: MetroLine) {
  return [track, reverse?.track ?? []].flatMap(path => path.slice(1).map(([x, z], i): MetroCrossing => {
    const [tx, tz] = path[i]
    return [Math.min(x, tx), Math.min(z, tz), Math.max(x, tx), Math.max(z, tz)]
  }))
}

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

/** The train needs straight track beyond both ends of each platform edge. */
function throughTracks(line: MetroLine, stop: MetroStop) {
  const paths = [line.track, line.reverse?.track ?? []]
  return [0, WIDE_METRO_TRACKS].every(across => {
    const point = (along: number): RailPoint => {
      const [x, , z] = surfaceStationCell(stop, along, 0, across)
      return [x, z]
    }
    return [-corridorEnd, corridorEnd].every(end => {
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

function surfaceSite(terrain: Terrain, stop: MetroStop, end: number) {
  const direction = Math.sign(end)
  const [x, , z] = surfaceStationCell(stop, end, 0, middle)
  const [nx, , nz] = surfaceStationCell(stop, end + direction, 0, middle)
  const floor = stop.trail ? terrain.dockTrailAt(x, z)?.at[1] : terrain.surface(nx, nz)
  if (floor === undefined || floor >= HEIGHT - 8) return
  const station = footprint(stop, -SURFACE_PLATFORM_END, SURFACE_PLATFORM_END, -4, WIDE_METRO_TRACKS + 4)
  const access = footprint(stop, direction * WIDE_METRO_PLATFORM_END, end + direction, middle - 2, middle + 2)
  for (const box of [station, access]) {
    const [a, b, c, d] = box
    if (terrain.edgeDistance(a, b) < 2 || terrain.edgeDistance(c, d) < 2 || terrain.dock.reserves(a, c, b, d)) return
    if ([...terrain.nearbySurfacePrefabs((a + c) / 2, (b + d) / 2, Math.max(c - a, d - b) / 2 + 2)].some(prefab =>
      overlaps(box, [prefab.minX, prefab.minZ, prefab.maxX, prefab.maxZ], 1))) return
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

/** Put a stop at grade only when its platform and access fit without moving neighboring stops. */
export function trySurfaceStation(terrain: Terrain, lines: readonly MetroLine[], stops: readonly MetroStop[], stop: MetroStop,
  reuseOverland?: true) {
  if (!stop.wide || !stop.oppositeRail || stop.hub || stop.transfer) return false
  const line = lines[stop.line]
  if (stop.rail[1] !== line.height || !throughTracks(line, stop)) return false
  const corridors = lines.map(trackBoxes)
  const ends = stop.trail ? [18 + (stop.trailApproach ?? 0)] : [24, -24, 28, -28, 32, -32]
  for (const end of ends) {
    const site = surfaceSite(terrain, stop, end)
    if (!site || site.height < line.height) continue
    const { area, height, entrance } = site
    const reach = (height - line.height) * METRO_RAMP_RUN + 8
    if (line.crossings?.some(box => overlaps(box, area, reach)) ||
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
