import type { Terrain } from '../terrain'
import { hashAt } from '../noise'
import { METRO_COVERAGE_GENERATOR_VERSION, METRO_RIGHT_OF_WAY_GENERATOR_VERSION, type Vec3 } from '../grid'
import { minimumRide } from './corridor-sites'
import { planDockAccess } from './dock-access'
import type { MetroLine, MetroNetwork, MetroStop, RailPoint } from './network'
import { METRO_SHAFT_SHIFT, REGIONAL_METRO_HEIGHT, stationFootprint, WIDE_METRO_PLATFORM_END, WIDE_METRO_SHAFT, WIDE_METRO_TRACKS } from './network'
import { clearsMetroEntrances } from './station-access'
import { prefabOn } from './surface-site'
import { coastalBend } from './coastal-bend'
import { dockTerminalClearsHarbor, harborBend, METRO_TERMINAL_RUN, trackClearsHarbor } from './harbor-clearance'
import { wetTunnelCeiling } from './water-clearance'
import { inStarterClearing } from './clearing'

const LINE_NAMES = ['Hafenring', 'Nordbogen', 'Inselspange']
const MARGIN = 19
const STATION_GAP = 38
const TRACK_SEPARATION = 10

interface Site { point: RailPoint; name: string; score: number }
interface PlannedStop { point: RailPoint; entrance: Vec3; shaft: Vec3; name: string; hub: boolean }

function dryEntrance(terrain: Terrain, x: number, z: number) {
  if (terrain.reservesDock(x - 4, x + 4, z - 4, z + 4)) return
  const heights = [[0, 0], [-3, -3], [3, -3], [-3, 3], [3, 3]].map(([dx, dz]) => terrain.surface(x + dx, z + dz))
  const lowest = Math.min(...heights), highest = Math.max(...heights)
  if (highest - lowest > 7 || lowest <= terrain.waterlineAt(x, z) || terrain.forbiddenPrefabGround(x, z, heights[0])) return
  return heights[0]
}

export function siteOptions(center: RailPoint, reach: number) {
  return [center, ...[10, 18, 28, 42, 60, 74, 88].filter(distance => distance <= reach).flatMap(distance =>
    [[0, -1], [-1, 0], [1, 0], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]].map(([dx, dz]): RailPoint =>
      [center[0] + dx * distance, center[1] + dz * distance]))]
}

function bounds(terrain: Terrain, [x, z]: RailPoint) {
  return x >= terrain.minX + MARGIN && x <= terrain.maxX - MARGIN && z >= terrain.minZ + MARGIN && z <= terrain.maxZ - MARGIN
}

function shift(point: RailPoint, axis: 0 | 1, amount: number): RailPoint {
  return axis === 0 ? [point[0], point[1] + amount] : [point[0] + amount, point[1]]
}

function crossesTrack([minX, minZ]: RailPoint, [maxX, maxZ]: RailPoint, lines: readonly MetroLine[], margin: number) {
  return lines.some(({ track }) => track.some(([ax, az], i) => {
    if (i === 0) return false
    const [bx, bz] = track[i - 1]
    return maxX >= Math.min(ax, bx) - margin && minX <= Math.max(ax, bx) + margin &&
      maxZ >= Math.min(az, bz) - margin && minZ <= Math.max(az, bz) + margin
  }))
}

export function option(terrain: Terrain, sites: Iterable<RailPoint>, axis: 0 | 1, side: -1 | 1,
  occupied: readonly MetroStop[], lines: readonly MetroLine[], dual: boolean, distance = 23,
  wide = false, trail?: Vec3, interchange?: MetroStop, railLevel = REGIONAL_METRO_HEIGHT) {
  for (const point of sites) {
    if (!bounds(terrain, point) || occupied.some(stop => Math.hypot(stop.rail[0] - point[0], stop.rail[2] - point[1]) < distance)) continue
    const [ax, az] = shift(point, axis, side * (wide ? WIDE_METRO_SHAFT : dual ? 5 : 7))
    const x = ax + (wide && axis === 0 ? METRO_SHAFT_SHIFT : 0)
    const z = az + (wide && axis === 1 ? METRO_SHAFT_SHIFT : 0)
    const [dx, dz] = axis === 0 ? [9, side * 2] : [side * 2, 9]
    const frontX = dual ? x + dx : x, frontZ = dual ? z + dz : z
    if (terrain.version >= METRO_COVERAGE_GENERATOR_VERSION &&
      !clearsMetroEntrances([frontX + .5, 0, frontZ + .5], occupied, interchange)) continue
    const overlapsEntrance = occupied.some(stop => {
      const [sx, , sz] = dual ? stop.shaft : stop.rail
      const gap = dual ? 21 : 13
      return Math.abs(x - sx) < gap && Math.abs(z - sz) < gap
    })
    if (overlapsEntrance) continue
    const lateral = Math.min(-2 * side, 6 * side), far = Math.max(-2 * side, 6 * side)
    const lower: RailPoint = axis === 0 ? [x - 4, z + lateral] : [x + lateral, z - 4]
    const upper: RailPoint = axis === 0 ? [x + 5, z + far] : [x + far, z + 5]
    if (dual ? crossesTrack(lower, upper, lines, 5) : crossesTrack([x, z], [x, z], lines, 8)) continue
    if (wide && terrain.dock.reserves(frontX - 4, frontX + 4, frontZ - 4, frontZ + 4)) continue
    const height = trail ? trail[1] : dryEntrance(terrain, frontX + Number(dual && axis === 0), frontZ + Number(dual && axis === 1))
    const reach = dual ? 11 : 4
    if (height === undefined || prefabOn(terrain, [x - reach, z - reach, x + reach, z + reach])) continue
    if (trail && !openTrailPavilion(terrain, x, z, frontX, frontZ, axis, side, trail)) continue
    if (terrain.version >= METRO_RIGHT_OF_WAY_GENERATOR_VERSION) {
      const length = WIDE_METRO_PLATFORM_END + 1
      const room = stationFootprint({ rail: [point[0], 0, point[1]], axis, side }, -length, length, -5, WIDE_METRO_TRACKS + 5)
      const [a, b, c, d] = room
      const end = Math.max(13, (trail?.[axis * 2] ?? -Infinity) - (axis === 0 ? x : z))
      const [sx, sz, ex, ez] = stationFootprint({ rail: [x, 0, z], axis, side }, -12, end, -3, 7)
      if (inStarterClearing(terrain, a, b, c, d) || inStarterClearing(terrain, sx, sz, ex, ez)) continue
      if (terrain.dock.reserves(a, c, b, d) || terrain.dock.reserves(sx, ex, sz, ez) || wetTunnelCeiling(terrain, room) < railLevel) continue
    }
    const shaft: Vec3 = [x + .5, height + 1, z + .5]
    const entrance: Vec3 = dual ? [frontX + .5, height + 1, frontZ + .5]
      : [shaft[0] + (axis === 0 ? 3 : 0), shaft[1], shaft[2] + (axis === 1 ? 3 : 0)]
    return { point, entrance, shaft }
  }
}

/** Reserve a dock stop only where the entrance can actually be reached from the pier. */
export function dockStation(terrain: Terrain, points: Iterable<RailPoint>, axis: 0 | 1, side: -1 | 1,
  stops: readonly MetroStop[], lines: readonly MetroLine[], railLevel = REGIONAL_METRO_HEIGHT) {
  for (const site of dockSites(terrain, points, axis, side, stops, lines, railLevel)) return site
}

function* dockSites(terrain: Terrain, points: Iterable<RailPoint>, axis: 0 | 1, side: -1 | 1,
  stops: readonly MetroStop[], lines: readonly MetroLine[], railLevel: number) {
  for (const point of points) {
    if (!dockTerminalClearsHarbor(terrain, point, axis, side)) continue
    const site = option(terrain, [point], axis, side, stops, lines, true, 20, true, undefined, undefined, railLevel)
    if (site && planDockAccess(terrain, { entrance: site.entrance, axis }, stops)) yield { ...site, axis, side }
  }
}

/** The station builds the approach floor up to the last row before the existing trail. */
function openTrailPavilion(terrain: Terrain, x: number, z: number, frontX: number, frontZ: number, axis: 0 | 1,
  side: -1 | 1, [tx, height, tz]: Vec3) {
  if (terrain.reservesDock(frontX - 5, frontX + 5, frontZ - 5, frontZ + 5) ||
    Math.abs(height - terrain.surface(frontX, frontZ)) > 10) return false
  const end = axis === 0 ? tx - x : tz - z
  if (terrain.version >= METRO_RIGHT_OF_WAY_GENERATOR_VERSION && end > 11 &&
    prefabOn(terrain, stationFootprint({ rail: [x, 0, z], axis, side }, 11, end - 1, 1, 3))) return false
  for (let u = 5; u <= end; u++) for (let v = u <= 9 ? -2 : 1; v <= (u <= 9 ? 6 : 3); v++) {
    const px = x + (axis === 0 ? u : side * v), pz = z + (axis === 1 ? u : side * v)
    const existing = terrain.dockTrailAt(px, pz)
    if (existing === null || (existing && (u < 10 || existing.at[1] !== height || existing.stair !== undefined)) ||
      u > 9 && !existing && Math.abs(terrain.surface(px, pz) - height) > 10) return false
  }
  return true
}

export function trackFor(terrain: Terrain, stations: readonly RailPoint[], axis: 0 | 1, side: -1 | 1, dual: boolean,
  wide = false, islandCrossing = false) {
  const other = axis === 0 ? 1 : 0
  const separation = wide ? WIDE_METRO_TRACKS : TRACK_SEPARATION
  const offset = side * separation
  const returnShift = (from: RailPoint, to: RailPoint) => {
    const offsetRoom = wide ? Math.max(8, Math.floor(Math.abs(from[axis] - to[axis]) / 2) - 21) : separation
    return Math.sign((from[other] - to[other]) * side) * Math.min(separation, offsetRoom)
  }
  const turn = (along: number, across: number): RailPoint => axis === 0 ? [along, across] : [across, along]
  const points: RailPoint[] = [stations[0]]
  const marks = [0]
  const bends: number[] = []
  const append = (point: RailPoint) => {
    const last = points.at(-1)!
    if (point[0] !== last[0] || point[1] !== last[1]) points.push(point)
  }
  for (let i = 1; i < stations.length; i++) {
    const from = stations[i - 1], to = stations[i]
    const preferred = islandCrossing && from[other] !== to[other]
      ? coastalBend(terrain, from, to, axis, side * WIDE_METRO_TRACKS) : Math.round((from[axis] + to[axis]) / 2)
    const middle = dual && from[other] !== to[other]
      ? harborBend(terrain, from, to, axis, preferred, offset, returnShift(from, to)) : preferred
    bends.push(middle)
    if (from[other] !== to[other]) {
      append(turn(middle, from[other]))
      append(turn(middle, to[other]))
    }
    append(to)
    marks.push(points.length - 1)
  }
  const first = stations[0], last = stations.at(-1)!
  const lateral = stations.map(point => point[other])
  const low = axis === 0 ? terrain.minZ : terrain.minX
  const high = axis === 0 ? terrain.maxZ : terrain.maxX
  const left = Math.min(...lateral) - 12, right = Math.max(...lateral) + 12
  const lane = left >= low + 5 ? left : right <= high - 5 ? right : low + 5
  if (dual) {
    const terminal = wide ? METRO_TERMINAL_RUN : 8
    const returnMarks: number[] = []
    append(turn(last[axis] + terminal, last[other]))
    append(turn(last[axis] + terminal, last[other] + offset))
    append(turn(last[axis], last[other] + offset))
    returnMarks.push(points.length - 1)
    for (let i = stations.length - 1; i > 0; i--) {
      const from = stations[i], to = stations[i - 1]
      if (from[other] !== to[other]) {
        const middle = bends[i - 1] + returnShift(to, from)
        append(turn(middle, from[other] + offset))
        append(turn(middle, to[other] + offset))
      }
      append(turn(to[axis], to[other] + offset))
      returnMarks.push(points.length - 1)
    }
    append(turn(first[axis] - terminal, first[other] + offset))
    append(turn(first[axis] - terminal, first[other]))
    append(first)
    return { points, marks, returnMarks }
  }
  append(turn(last[axis] + 8, last[other]))
  append(turn(last[axis] + 8, lane))
  append(turn(first[axis] - 8, lane))
  append(turn(first[axis] - 8, first[other]))
  append(first)
  return { points, marks, returnMarks: [] }
}

export function targets(terrain: Terrain, origin: RailPoint, seed: number): Site[] {
  const result: Site[] = []
  for (const prefab of terrain.surfacePrefabs) {
    if (!prefab.design.landmark || terrain.surface(prefab.x, prefab.z) <= terrain.waterlineAt(prefab.x, prefab.z)) continue
    const away = Math.hypot(prefab.x - origin[0], prefab.z - origin[1])
    if (away < 55) continue
    const entrance = prefab.accessPoints[0]?.at
    const name = prefab.configuration.get('Gipfelname') ?? prefab.design.name
    result.push({ point: entrance ? [entrance[0], entrance[2]] : [prefab.x, prefab.z], name: String(name),
      score: away * .55 + Math.min(prefab.width * prefab.length, 240) + hashAt(prefab.x, 77, prefab.z, seed) * 60 })
  }
  if (terrain.urban) result.push({ point: [0, 0], name: 'Stadtmitte', score: terrain.width * .7 })
  for (const lake of terrain.lakes) result.push({ point: [Math.round(lake.x + lake.rx + 9), Math.round(lake.z)],
    name: 'Seeufer', score: terrain.width * .22 })
  const step = Math.max(32, Math.floor(Math.min(terrain.width, terrain.depth) / 9))
  for (let z = terrain.minZ + step; z < terrain.maxZ; z += step) for (let x = terrain.minX + step; x < terrain.maxX; x += step) {
    const away = Math.hypot(x - origin[0], z - origin[1])
    if (away < 50 || terrain.surface(x, z) <= terrain.waterlineAt(x, z) + 1) continue
    result.push({ point: [x, z], name: 'Inland', score: -200 + Math.min(away, 600) * .13 + hashAt(x, 17, z, seed) * 30 })
  }
  return result.sort((a, b) => b.score - a.score)
}

function* findStops(terrain: Terrain, origin: RailPoint, candidates: readonly Site[], occupied: readonly MetroStop[],
  lines: readonly MetroLine[], wanted: number, axis: 0 | 1, side: -1 | 1, dual: boolean, distributed: boolean,
  railLevel: number): Generator<PlannedStop[]> {
  const gap = distributed ? minimumRide(Math.max(terrain.width, terrain.depth)) : 0
  const starts = siteOptions(origin, dual ? 88 : 60)
  const hubs = distributed ? dockSites(terrain, starts, axis, side, occupied, lines, railLevel)
    : [option(terrain, starts, axis, side, occupied, lines, dual, 18)]
  for (const hub of hubs) {
    if (!hub) return
    const selected = [{ ...hub, name: 'Bootssteg', hub: true }]
    for (const site of candidates) {
      if (selected.length >= wanted) break
      const sites = siteOptions(site.point, 42).filter(candidate => selected.every(({ point }) =>
        Math.abs(point[axis] - candidate[axis]) >= Math.max(STATION_GAP, gap * .5) &&
        Math.hypot(point[0] - candidate[0], point[1] - candidate[1]) >= Math.max(gap, wanted === 4 ? 106 : 44)))
      const found = option(terrain, sites, axis, side, occupied, lines, dual, 56, distributed, undefined, undefined, railLevel)
      if (!found) continue
      const duplicate = selected.filter(stop => stop.name === site.name || stop.name.startsWith(site.name + ' · ')).length
      const name = duplicate ? `${site.name} · ${duplicate + 1}` : site.name
      selected.push({ ...found, name, hub: false })
    }
    yield selected
    if (terrain.version < METRO_RIGHT_OF_WAY_GENERATOR_VERSION || Math.max(terrain.width, terrain.depth) > 512) break
  }
}

/** Build separate closed circuits at different levels and keep their docks within the same interchange. */
export function planMetro(terrain: Terrain, seed: number, dual = false, wide = false): MetroNetwork {
  const [x, , z] = terrain.dock.trailHead
  const origin: RailPoint = [x, z - 18]
  const lines: MetroLine[] = [], stops: MetroStop[] = []
  const candidates = targets(terrain, origin, seed)
  const span = Math.max(terrain.width, terrain.depth)
  const desired = !wide && span >= 5000 ? 3 : !wide && span >= 1400 ? 2 : 1
  const wanted = wide ? 2 : span >= 1200 ? 4 : span >= 500 ? 3 : 2
  for (let index = 0; index < desired; index++) {
    const id = lines.length, height = -16 - id * 13
    const target = candidates.find(site => !stops.some(stop => Math.hypot(site.point[0] - stop.rail[0], site.point[1] - stop.rail[2]) < 70))
    if (!target) break
    const preferred = Math.abs(target.point[0] - x) > Math.abs(target.point[1] - z) ? 0 : 1
    const preferredSide = hashAt(x, index, z, seed) < .5 ? -1 : 1
    const orientations = [[preferred, preferredSide], [preferred, -preferredSide],
      [1 - preferred, preferredSide], [1 - preferred, -preferredSide]] as [0 | 1, -1 | 1][]
    let best: { axis: 0 | 1; side: -1 | 1; selected: PlannedStop[];
      layout: ReturnType<typeof trackFor> } | undefined
    for (const [axis, side] of orientations) {
      for (const selected of findStops(terrain, origin, candidates, stops, lines, wanted, axis, side, dual,
        terrain.version >= METRO_COVERAGE_GENERATOR_VERSION, height)) {
        if (selected.length < 2 || selected.length <= (best?.selected.length ?? 0)) continue
        selected.sort((a, b) => a.point[axis] - b.point[axis])
        const layout = trackFor(terrain, selected.map(stop => stop.point), axis, side, dual, wide)
        if (!trackClearsHarbor(terrain, layout.points)) continue
        best = { axis, side, selected, layout }
        break
      }
      if (best?.selected.length === wanted) break
    }
    if (!best) continue
    const { selected, axis, side, layout: { points, marks, returnMarks } } = best
    const style = Math.floor(hashAt(x, id + 213, z, seed) * 4)
    const services = selected.map(({ point, entrance, shaft, name, hub }, station) => {
      const [px, pz] = shift(point, axis, side * (wide ? WIDE_METRO_TRACKS / 2 : dual ? 5 : 4))
      const [rx, rz] = shift(point, axis, side * (wide ? WIDE_METRO_TRACKS : TRACK_SEPARATION))
      const stop: MetroStop = { id: stops.length, line: id, rail: [point[0] + .5, height, point[1] + .5],
        ...(dual && { oppositeRail: [rx + .5, height, rz + .5] as Vec3 }),
        platform: [px + .5, height + 1, pz + .5], entrance, shaft, name, hub, axis, side,
        style: (style + station + id) % 4, ...(wide && { wide: true as const }) }
      stops.push(stop)
      return { id: stop.id, point: marks[station] }
    })
    const inbound = returnMarks.map((point, i) => ({ id: services[services.length - 1 - i].id, point, returning: true as const }))
    lines.push({ id, height, name: LINE_NAMES[id], style, stops: [...services, ...inbound], track: points,
      ...(wide && { threeWagons: true as const }) })
  }
  if (dual && lines.length > 1) for (const stop of stops) if (stop.hub) stop.transfer = true
  return { lines, stops }
}
