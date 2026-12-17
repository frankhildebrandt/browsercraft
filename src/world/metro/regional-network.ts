import type { Terrain } from '../terrain'
import { hashAt } from '../noise'
import type { Vec3 } from '../grid'
import { METRO_COVERAGE_GENERATOR_VERSION, METRO_INTERCHANGE_GENERATOR_VERSION, METRO_RIGHT_OF_WAY_GENERATOR_VERSION,
  METRO_SURFACE_STOPS_GENERATOR_VERSION, METRO_WAYPOINT_GENERATOR_VERSION } from '../grid'
import { connectCrossings } from './crossing-stations'
import { trackCrossings } from './track-crossings'
import { clearsBedrock } from './submerged-transfers'
import { planDockAccess } from './dock-access'
import { setCrossingGrades } from './grades'
import { REGIONAL_METRO_HEIGHT, WIDE_METRO_TRACKS, type MetroLine, type MetroNetwork, type MetroStop, type RailPoint } from './network'
import { dockStation, option, planMetro, siteOptions, targets, trackFor } from './plan'
import { ringTracks } from './ring'
import { ringLayouts } from './ring-layouts'
import { hasRockRoof, ridgeCorridors, type RidgeCorridor } from './ridge-corridor'
import { finishMetroRoutes } from './surface-route'
import { stationUnderTrail, trailStations, type TrailStation } from './trail-stations'
import { raiseMountainPlatforms } from './mountain-platforms'
import { planSurfaceStations } from './overland-stops'
import { countrysideSites, minimumRide } from './corridor-sites'
import { consolidateMetroEntrances } from './station-access'
import { railMode } from './open-rail-mode'
import { planOpenRail } from './open-rail'
import { raiseShallowStations } from './shallow-stations'
import { raiseTransferStations } from './raised-transfers'
import { planViaductStations } from './viaduct-stations'
import { surfacePlatforms } from './surface-site'
import { surfaceDockTrackClearance } from './surface-stations'
import { dockTerminalClearsHarbor, trackClearsHarbor } from './harbor-clearance'
import { finishWaterGrades } from './water-grades'
import { sharedPlatformAccess } from './shared-platform'

function connectDock(terrain: Terrain, network: MetroNetwork) {
  const hubs = network.stops.filter(stop => stop.hub)
    .sort((a, b) => Math.hypot(a.entrance[0] - terrain.dock.centerX, a.entrance[2] - terrain.dock.trailHead[2]) -
      Math.hypot(b.entrance[0] - terrain.dock.centerX, b.entrance[2] - terrain.dock.trailHead[2]))
  for (const hub of hubs) {
    const [x, y, z] = hub.entrance.map(Math.floor)
    const trail = terrain.dockTrailAt(x + (hub.axis === 0 ? 2 : 0), z + (hub.axis === 1 ? 2 : 0))
    if (!hub.trail && !hub.surface && trail && !trail.work && trail.stair === undefined && Math.abs(trail.at[1] + 1 - y) <= 3) {
      hub.entrance[1] = hub.shaft[1] = trail.at[1] + 1
    }
    const access = planDockAccess(terrain, hub, network.stops, surfaceDockTrackClearance(terrain, network.lines[hub.line], hub))
    if (access) {
      hub.dockAccess = access.sign
      hub.dockPosts = access.posts
      return { ...network, dockPath: access.path }
    }
    hub.entrance[1] = hub.shaft[1] = y
  }
  return network
}

type Axis = 0 | 1
type Side = -1 | 1
type Site = NonNullable<ReturnType<typeof option>> & { axis: Axis; side: Side; hub?: true; trail?: TrailStation; setback?: number }
type Layout = ReturnType<typeof trackFor> & { reverse?: MetroLine['reverse'] }
const names = { 'north-south': 'Nord-Süd-Linie', 'east-west': 'Ost-West-Linie', ring: 'Ringlinie', islands: 'Archipel-Express' } as const
const distance = (a: RailPoint, b: RailPoint) => Math.hypot(a[0] - b[0], a[1] - b[1])
const pointAt = (stop: MetroStop): RailPoint => [Math.floor(stop.rail[0]), Math.floor(stop.rail[2])]
const xy = (axis: Axis, along: number, across: number): RailPoint => axis === 0 ? [along, across] : [across, along]

/** Plan named corridors first, then put stations at regular intervals along each corridor. */
export function planMetroNetwork(terrain: Terrain, seed: number): MetroNetwork {
  const lines: MetroLine[] = [], stops: MetroStop[] = []
  const wide = terrain.version >= METRO_WAYPOINT_GENERATOR_VERSION
  const surfaceStops = terrain.version >= METRO_SURFACE_STOPS_GENERATOR_VERSION
  const separation = wide ? WIDE_METRO_TRACKS : 10
  const span = Math.max(terrain.width, terrain.depth)
  const distributed = terrain.version >= METRO_COVERAGE_GENERATOR_VERSION
  const rideGap = minimumRide(span)
  const spacing = distributed ? Math.max(Math.round(rideGap * 1.55), Math.round(span / 15)) : Math.max(wide ? 90 : 62, Math.round(span / (wide ? 21 : 33)))
  const [dockX, , dockZ] = terrain.dock.trailHead
  const dock: RailPoint = [dockX, dockZ - 18]
  const islets = terrain.metroIslets.filter(([x, z]) => terrain.surface(Math.round(x), Math.round(z)) > terrain.waterlineAt(Math.round(x), Math.round(z)))
  const home = [...islets].sort((a, b) => distance(a, dock) - distance(b, dock))[0]
  const onMainIsland = (x: number, z: number) => !home || islets.every(island => distance([x, z], home) <= distance([x, z], island))
  const land: RailPoint[] = []
  const sample = Math.max(18, Math.round(Math.min(terrain.width, terrain.depth) / 34))
  for (let z = terrain.minZ + sample; z < terrain.maxZ; z += sample) for (let x = terrain.minX + sample; x < terrain.maxX; x += sample) {
    if (onMainIsland(x, z) && terrain.surface(x, z) > terrain.waterlineAt(x, z) + 1) land.push([x, z])
  }
  const dryBounds = ([0, 1] as const).map(axis => [Math.min(...land.map(p => p[axis])), Math.max(...land.map(p => p[axis]))])
  const center = dryBounds.map(([a, b]) => Math.round((a + b) / 2)) as RailPoint
  const landmarks = terrain.surfacePrefabs.filter(prefab => prefab.design.landmark)
  const trails = wide ? trailStations(terrain) : []
  const positions = new Map<string, { point: RailPoint; trail: TrailStation; setback: number }[]>()
  const usedNames = new Set<string>()
  let groups = 0

  function find(points: Iterable<RailPoint>, axis: Axis, side: Side, separation = distributed ? rideGap : spacing * .72, interchange?: MetroStop): Site | undefined {
    const site = option(terrain, points, axis, side, stops, lines, true, separation, wide, undefined, interchange)
    if (site) return { ...site, axis, side }
  }

  function stationName(site: Pick<Site, 'point' | 'trail' | 'hub'> & { entrance?: Vec3 }, namesInUse = usedNames) {
    if (site.hub) return 'Bootssteg'
    if (site.trail?.name && !namesInUse.has(site.trail.name)) return site.trail.name
    const [x, z] = site.point
    const landmark = landmarks.filter(prefab => Math.hypot(prefab.x - x, prefab.z - z) < spacing * .75)
      .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]
    const landmarkName = landmark && String(landmark.configuration.get('Gipfelname') ?? landmark.design.name)
    if (landmarkName && !namesInUse.has(landmarkName)) return landmarkName
    const [dx, dz] = [x - center[0], z - center[1]]
    const direction = Math.abs(dx) > Math.abs(dz) ? (dx < 0 ? 'West' : 'Ost') : (dz < 0 ? 'Nord' : 'Süd')
    const elevation = (site.entrance?.[1] ?? terrain.surface(x, z) + 1) - terrain.waterlineAt(x, z)
    const common = ['hang', 'ufer', 'höhe', 'terrasse', 'pass', 'kamm', 'grund', 'warte', 'bogen', 'feld', 'tal', 'kap',
      'klippe', 'bucht', 'rücken', 'pforte', 'pier']
    const regional = ['gipsduenen', 'wueste', 'salzpfanne', 'sandstein', 'rotbruch'].includes(terrain.biome)
      ? ['dünen', 'schlucht', 'plateau', 'oase', 'senke', 'quell', 'felsentor']
      : terrain.biome === 'urban' ? ['markt', 'tor', 'park', 'quartier', 'platz', 'gärten']
      : ['wald', 'weide', 'garten', 'hain', 'moos', 'grat', 'wiesen']
    const features = [...common, ...regional]
    const start = elevation < 8 ? 1 : Math.floor(hashAt(x, 244, z, seed) * features.length)
    for (let i = 0; i < features.length; i++) {
      const candidate = direction + features[(start + i) % features.length]
      if (!namesInUse.has(candidate)) return candidate
    }
    return direction + 'kap ' + Math.round(Math.hypot(dx, dz) / 100)
  }

  function add(sites: Site[], kind: NonNullable<MetroLine['kind']>, custom?: Layout, parallel?: { peer: MetroStop; point: RailPoint }) {
    if (sites.length < 2) return []
    const { axis, side } = sites[0]
    if (!custom) sites.sort((a, b) => a.point[axis] - b.point[axis])
    const layout: Layout = custom ?? trackFor(terrain, sites.map(site => site.point), axis, side, true, wide, distributed && kind === 'islands')
    if (!trackClearsHarbor(terrain, layout.points) || layout.reverse && !trackClearsHarbor(terrain, layout.reverse.track)) return []
    const id = lines.length, height = REGIONAL_METRO_HEIGHT
    const style = Math.floor(hashAt(dockX, 213 + id, dockZ, seed) * 4)
    const namesInUse = new Set(usedNames)
    const stations = sites.map((site, i): MetroStop => {
      const [x, z] = site.point
      const { axis, side } = site
      const name = stationName(site, namesInUse)
      namesInUse.add(name)
      const across = (n: number): Vec3 => [x + .5 + (axis === 1 ? side * n : 0), height, z + .5 + (axis === 0 ? side * n : 0)]
      const platform = across(separation / 2)
      platform[1]++
      return { id: stops.length + i, line: id, rail: across(0), oppositeRail: across(separation), platform, axis, side, name,
        shaft: site.shaft, entrance: site.entrance, hub: !!site.hub, style: (style + i) % 4, enclosedStairs: true,
        ...(wide && { wide: true as const }), trail: site.trail?.trail, trailApproach: site.setback }
    })
    const visits = stations.map(({ id }, i) => ({ id, point: layout.marks[i] }))
    const inbound = layout.returnMarks.map((point, i) => ({ id: stations[stations.length - 1 - i].id, point, returning: true as const }))
    const reverse = layout.reverse && { track: layout.reverse.track,
      stops: layout.reverse.stops.map(visit => ({ ...visit, id: stations[visit.id].id })) }
    const line: MetroLine = { id, style, height, kind, name: names[kind], track: layout.points, stops: [...visits, ...inbound], reverse,
      ...(wide && { threeWagons: true as const }) }
    if (terrain.version >= METRO_INTERCHANGE_GENERATOR_VERSION && !clearsBedrock(terrain, line, lines)) return []
    setCrossingGrades(line, lines, stations, !!parallel, distributed)
    if (parallel) {
      const peer = parallel.peer
      const match = stations.find(stop => distance(pointAt(stop), parallel.point) === 0)!
      if (match.rail[1] !== peer.rail[1]) return []
      if (terrain.version >= METRO_RIGHT_OF_WAY_GENERATOR_VERSION) {
        const access = sharedPlatformAccess({ ...peer, sharedPlatform: 'returning', interchange: groups },
          { ...match, sharedPlatform: 'primary', interchange: groups })
        const [x, , z] = access.bottom, [ex, ez] = access.port
        if (terrain.dock.reserves(Math.min(x, ex) - 2, Math.max(x, ex) + 2, Math.min(z, ez) - 2, Math.max(z, ez) + 2)) return []
      }
      match.sharedPlatform = 'primary'
      peer.sharedPlatform = 'returning'
    }
    for (const stop of stations) usedNames.add(stop.name)
    lines.push(line)
    stops.push(...stations)
    return stations
  }

  function trailSite(along: number, alignment: number, axis: Axis, side: Side, sites: readonly Site[], search: number, exact = false,
    gap = distributed ? rideGap : Math.max(80, spacing * .58)) {
    const key = `${axis},${side}`
    let points = positions.get(key)
    if (!points) positions.set(key, points = trails.flatMap(trail => [0, 4, 8, 12].map(setback =>
      ({ point: stationUnderTrail(trail, axis, side, setback), trail, setback }))))
    const candidates = points.filter(({ point }) => (exact ? point[1 - axis] === alignment : Math.abs(point[1 - axis] - alignment) <= search)
      && Math.abs(point[axis] - along) <= spacing * (distributed ? .45 : .8) && sites.every(other =>
        Math.abs(other.point[axis] - point[axis]) > gap && distance(other.point, point) > gap))
    const score = ({ point, trail }: typeof candidates[number]) => Math.abs(point[axis] - along) +
      Math.abs(point[1 - axis] - alignment) * .65 - (trail.name && !usedNames.has(trail.name) ? spacing * .18 : 0)
    const checked = new Set<string>()
    for (const { point, trail, setback } of candidates.sort((a, b) => score(a) + a.setback - score(b) - b.setback)) {
      const box = `${Math.floor(point[0] / 3)},${Math.floor(point[1] / 3)},${setback}`
      if (checked.has(box)) continue
      checked.add(box)
      const placed = option(terrain, [point], axis, side, stops, lines, true, gap, wide, trail.at)
      if (placed) return { ...placed, axis, side, trail, setback }
      if (checked.size >= 135) break
    }
  }

  function wantsSurface() {
    return distributed && railMode(seed, lines.length) === 'overground'
  }

  function findHub(axis: Axis, side: Side): Site | undefined {
    const starts = siteOptions(dock, 88).filter(point => dockTerminalClearsHarbor(terrain, point, axis, side))
    if (wantsSurface()) {
      const open = dockStation(terrain, surfacePlatforms(terrain, starts, axis, side), axis, side, stops, lines)
      if (open) return open
    }
    const normal = distributed ? dockStation(terrain, starts, axis, side, stops, lines)
      : find(siteOptions(dock, 88), axis, side, 20)
    if (!wide) return normal
    const [x, y, z] = terrain.dock.trailHead
    const connected = new Set([...terrain.accessRoutes.map(route => route.path), ...terrain.hikingTrails.map(route => route.dockApproach)]
      .flatMap(path => path?.[0]?.join(',') === `${x},${y},${z - 1}` ? path.slice(0, 105).map(at => at.join(',')) : []))
    const near = trails.filter(({ at }) => at[2] < z - 3 && Math.abs(at[1] - y) < 45 && connected.has(at.join(',')))
      .sort((a, b) => Math.abs(distance([a.at[0], a.at[2]], [x, z]) - 32) - Math.abs(distance([b.at[0], b.at[2]], [x, z]) - 32))
    for (const trail of near.slice(0, 70)) for (const setback of [0, 4, 8]) {
      const point = stationUnderTrail(trail, axis, side, setback)
      if (!dockTerminalClearsHarbor(terrain, point, axis, side)) continue
      const placed = option(terrain, [point], axis, side, stops, lines, true, 20, true, trail.at)
      if (placed) return { ...placed, axis, side, trail, setback }
    }
    return distributed ? normal ?? find(starts, axis, side, 20) : find(siteOptions([dock[0], dock[1] - 7], 88), axis, side, 20) ?? normal
  }

  function finish(network: MetroNetwork) {
    const connected = connectDock(terrain, network)
    if (!distributed) return connected
    if (!connected.dockPath) {
      const harbor = connected.stops.find(stop => stop.hub)
      if (harbor) for (const stop of connected.stops) {
        if (stop !== harbor && (harbor.interchange === undefined || stop.interchange !== harbor.interchange)) continue
        stop.name = 'Hafenhöhe'
        stop.hub = false
      }
    }
    consolidateMetroEntrances(connected)
    raiseTransferStations(terrain, connected.lines, connected.stops, seed)
    raiseShallowStations(terrain, connected.lines, connected.stops, seed)
    const covered = planViaductStations(terrain, connected.lines, connected.stops, seed, connected.dockPath)
    planOpenRail(terrain, connected.lines, connected.stops, seed, connected.dockPath)
    if (terrain.version >= METRO_RIGHT_OF_WAY_GENERATOR_VERSION) finishWaterGrades(terrain, connected.lines, connected.stops, covered)
    return connected
  }

  function connect(a: MetroStop, b: MetroStop) {
    const group = a.interchange ?? groups++
    b.name = a.name
    a.interchange = b.interchange = group
    a.transfer = b.transfer = true
  }

  function linear(kind: 'north-south' | 'east-west' | 'islands', anchor: Site, alignment: number, range: number[], interchange?: MetroStop) {
    const { axis, side } = anchor
    const sites = [anchor]
    const preferOpen = wantsSurface()
    const slotsCount = Math.max(1, (distributed ? Math.round : Math.ceil)((range[1] - range[0]) / spacing))
    const order = Array.from({ length: slotsCount + 1 }, (_, i) => i)
    if (distributed) order.unshift(order.pop()!)
    for (const i of order) {
      const along = Math.round(range[0] + (range[1] - range[0]) * i / slotsCount)
      const slots = [0, -18, 18, -40, 40, -80, 80].map(delta => xy(axis, along + delta, alignment))
        .filter(point => sites.every(site => Math.abs(site.point[axis] - point[axis]) > Math.max(38, spacing * .69)))
      const trail = wide && trailSite(along, alignment, axis, side, sites, distributed ? spacing * .8 : Math.max(105, spacing * 2.7))
      const country = distributed && (preferOpen || !trail) ?
        countrysideSites(terrain, land, axis, along, alignment, spacing, sample, sites.map(site => site.point), rideGap) : []
      const open = preferOpen && find(surfacePlatforms(terrain, country, axis, side), axis, side)
      const picked = open || trail || (distributed ? find(country, axis, side) : !wide && find(slots, axis, side))
      if (picked) sites.push(picked)
    }
    const stations = add(sites, kind)
    const change = stations.find(stop => distance(pointAt(stop), anchor.point) < 2)
    if (interchange && change) connect(interchange, change)
    return stations
  }

  if (land.length && (wide || span >= 720)) {
    for (const side of [1, -1] as const) {
      const start = findHub(1, side)
      if (!start) continue
      start.hub = true
      const candidates = [start.point[0], center[0], Math.round((start.point[0] + center[0]) / 2)]
      const dry = (x: number) => land.filter(point => Math.abs(point[0] - x) < sample * .75).length
      const align = candidates.sort((a, b) => dry(b) - dry(a))[0]
      if (linear('north-south', start, align, dryBounds[1]).length) break
    }
  }
  if (wide && !lines.length && trails.length) {
    // A sparse island may have one useful corridor entirely outside the regular survey.
    const priorities = trails.filter(trail => trail.name)
    for (const axis of [1, 0] as const) {
      for (const side of [1, -1] as const) {
        const start = findHub(axis, side)
        if (!start) continue
        const points = [...priorities].sort((a, b) => Math.abs(b.at[axis * 2] - start.point[axis]) - Math.abs(a.at[axis * 2] - start.point[axis]))
        for (const trail of points.filter((_, i) => i % 6 === 0).slice(0, 18)) {
          const point = stationUnderTrail(trail, axis, side)
          const stop = trailSite(point[axis], point[1 - axis], axis, side, [start], 130, false, distributed ? rideGap : 58)
          if (stop) {
            start.hub = true
            if (add([start, stop], axis === 1 ? 'north-south' : 'east-west').length) break
          }
        }
        if (!lines.length) for (const landmark of targets(terrain, dock, seed).filter(target => target.name !== 'Inland').slice(0, 8)) {
          if (Math.abs(landmark.point[axis] - start.point[axis]) < 95) continue
          const stop = find(siteOptions(landmark.point, 42), axis, side)
          if (!stop || Math.abs(stop.point[axis] - start.point[axis]) < (distributed ? rideGap : 80)) continue
          start.hub = true
          if (add([start, stop], axis === 1 ? 'north-south' : 'east-west').length) break
        }
        if (lines.length) break
      }
      if (lines.length) break
    }
  }
  if (!lines.length) {
    const fallback = planMetro(terrain, seed, true, wide)
    for (const stop of fallback.stops) {
      if (stop.name.startsWith('Inland')) {
        const site = { point: pointAt(stop), entrance: stop.entrance } as Site
        if (!land.length) center.splice(0, 2, ...dock)
        stop.name = stationName(site)
      }
      usedNames.add(stop.name)
      stop.enclosedStairs = true
    }
    if (surfaceStops) planSurfaceStations(terrain, fallback.lines, fallback.stops, seed)
    return finish(fallback)
  }

  if (span >= (distributed ? 768 : 1200)) {
    const north = [...stops].filter(stop => !stop.hub).sort((a, b) => Math.abs(a.rail[2] - center[1]) - Math.abs(b.rail[2] - center[1]))
    for (const crossing of north) {
      const [x, z] = pointAt(crossing)
      const start = find([40, -40, 58, -58, 79, -79].map(delta => [x + delta, z]), 0, 1, 23, crossing)
      if (start && linear('east-west', start, z, dryBounds[0], crossing).length) break
    }
  }

  if (islets.length > 1 && span >= 1150) {
    const remote = islets.filter(island => island !== home).sort((a, b) => distance(a, dock) - distance(b, dock))
    const ridges = new Map<string, RidgeCorridor[]>()
    function islandBranch(start: Site) {
      const { axis, side } = start
      const sites = [start]
      for (const pos of remote) {
        const center: RailPoint = [Math.round(pos[0]), Math.round(pos[1])]
        const sampled = wide && trailSite(center[axis], center[1 - axis], axis, side, sites, spacing * .85)
        const picked = sampled || find(siteOptions(center, 88), axis, side)
        if (picked && sites.every(existing => Math.abs(existing.point[axis] - picked.point[axis]) >= (distributed ? rideGap : wide ? 80 : 38))) sites.push(picked)
      }
      if (!distributed || sites.length < 2) return { sites }
      for (const [i, stop] of sites.entries()) {
        if (stop === start) continue
        const island = remote.reduce((a, b) => distance(a, stop.point) < distance(b, stop.point) ? a : b)
        const key = `${island.join(',')}/${axis}/${side}`
        let prospects = ridges.get(key)
        if (!prospects) {
          prospects = ridgeCorridors(terrain, island, islets, axis, side * separation, rideGap)
          ridges.set(key, prospects)
        }
        for (const ridge of prospects) {
          const outside = sites.filter((_, n) => n !== i)
          if (outside.some(({ point }) => point[axis] > ridge.near[axis] - rideGap && point[axis] < ridge.far[axis] + rideGap)) continue
          const near = find([ridge.near], axis, side), far = find([ridge.far], axis, side)
          if (!near || !far || !hasRockRoof(terrain, ridge, axis, side * separation)) continue
          const keepTrail = stop.trail && (stop.point[axis] <= ridge.near[axis] - rideGap || stop.point[axis] >= ridge.far[axis] + rideGap)
          return { sites: [...(keepTrail ? sites : outside), near, far], tunnel: ridge.tunnel }
        }
      }
      return { sites }
    }
    let linked = false
    if (wide) for (const peer of [...stops].sort((a, b) => distance(pointAt(a), remote[0]) - distance(pointAt(b), remote[0]))) {
      if (peer.transfer || peer.rail[1] !== REGIONAL_METRO_HEIGHT) continue
      const { axis, side } = peer
      const point = pointAt(peer)
      point[1 - axis] += side * (separation + 10)
      const start = find([point], axis, side, 24, peer)
      if (!start) continue
      const branch = islandBranch(start)
      const stations = add(branch.sites, 'islands', undefined, { peer, point })
      if (stations.length && branch.tunnel) lines[stations[0].line].ridgeTunnel = branch.tunnel
      const match = stations.find(stop => stop.sharedPlatform)
      if (match) { connect(peer, match); linked = true; break }
    }
    if (!linked) for (const previous of [...stops].sort((a, b) => distance(pointAt(a), remote[0]) - distance(pointAt(b), remote[0]))) {
      const anchor = pointAt(previous)
      const axis: Axis = Math.abs(remote[0][0] - anchor[0]) > Math.abs(remote[0][1] - anchor[1]) ? 0 : 1
      const start = find(siteOptions(anchor, 88), axis, 1, 25, previous)
      if (!start) continue
      const branch = islandBranch(start)
      const archipelago = add(branch.sites, 'islands')
      if (archipelago.length && branch.tunnel) lines[archipelago[0].line].ridgeTunnel = branch.tunnel
      const change = archipelago.find(stop => distance(pointAt(stop), start.point) < 2)
      if (change) {
        const crossesHub = terrain.version >= METRO_INTERCHANGE_GENERATOR_VERSION && previous.transfer &&
          stops.some(stop => stop.interchange === previous.interchange &&
            trackCrossings(lines[stop.line], lines[change.line]).some(at => distance(at, pointAt(stop)) <= 64))
        if (!crossesHub) connect(previous, change)
        break
      }
    }
  } else if (span >= 2250) {
    const east = stops.filter(stop => lines[stop.line].kind === 'east-west')
    const allowParallel = distributed && hashAt(dockX, 378, dockZ, seed) < .6
    const layouts = ringLayouts(east, center, dryBounds, separation, spacing, allowParallel,
      terrain.version >= METRO_INTERCHANGE_GENERATOR_VERSION)
    for (const { corners, interchange: rim, parallel } of layouts) {
      let transferSite = parallel && find([parallel], rim.axis, rim.side, 24, rim)
      if (parallel && !transferSite) continue
      const sites: Site[] = transferSite ? [transferSite] : []
      for (let edge = 0; edge < 4; edge++) {
        const from = corners[edge], to = corners[(edge + 1) % 4]
        const axis = (edge % 2) as Axis
        const side = (edge === 0 || edge === 3 ? 1 : -1) as Side
        const lateral = from[1 - axis]
        const dir = Math.sign(to[axis] - from[axis]), length = Math.abs(to[axis] - from[axis])
        const count = Math.max(1, Math.floor(length / spacing))
        const ringGap = (point: RailPoint) => {
          const inbound = xy(axis, point[axis], point[1 - axis] + side * separation)
          return sites.every(site => distance(site.point, point) >= rideGap && distance(inbound,
            xy(site.axis, site.point[site.axis], site.point[1 - site.axis] + site.side * separation)) >= rideGap)
        }
        const onRim = !parallel && axis === 1 && Math.floor(rim.rail[0]) === lateral
        if (onRim) {
          const along = Math.floor(rim.rail[2])
          const choices = [40, -40, 65, -65, 90, -90].map(delta => xy(axis, along + delta, lateral))
            .filter(point => (point[axis] - from[axis]) * dir > 26 && (to[axis] - point[axis]) * dir > 26 &&
              (!distributed || ringGap(point)))
          transferSite = find(choices, axis, side, 23, rim)
          if (transferSite) sites.push(transferSite)
        }
        for (let i = 0; i < count; i++) {
          const along = Math.round(from[axis] + dir * length * (i + .5) / count)
          const options = [0, -24, 24, -55, 55].map(delta => xy(axis, along + delta, lateral))
            .filter(point => (point[axis] - from[axis]) * dir > 26 && (to[axis] - point[axis]) * dir > 26 &&
              (distributed ? ringGap(point) : sites.every(site => distance(site.point, point) > spacing * .69)))
          const trail = wide && trailSite(along, lateral, axis, side, sites, 0, true)
          const site = trail || ((!wide || distributed) && find(options, axis, side))
          if (site && ((site.point[axis] - from[axis]) * dir < 26 || (to[axis] - site.point[axis]) * dir < 26)) continue
          if (site && (!distributed || ringGap(site.point))) sites.push(site)
        }
      }
      const ring = ringTracks(corners, sites, separation)
      if (ring && transferSite) {
        const stations = add(ring.sites, 'ring', ring, parallel && { peer: rim, point: parallel })
        const change = stations.find(stop => distance(pointAt(stop), transferSite!.point) < 2)
        if (change) { connect(rim, change); break }
      }
    }
  }
  if (terrain.version >= METRO_INTERCHANGE_GENERATOR_VERSION) {
    connectCrossings(terrain, lines, stops, stop => {
      const name = stationName({ point: pointAt(stop) })
      usedNames.add(name)
      return name
    })
  }
  if (surfaceStops) {
    finishMetroRoutes(terrain, lines, stops, seed)
    planSurfaceStations(terrain, lines, stops, seed)
    raiseMountainPlatforms(terrain, lines, stops, seed)
  } else {
    if (wide) raiseMountainPlatforms(terrain, lines, stops, seed)
    finishMetroRoutes(terrain, lines, stops, seed)
  }
  return finish({ lines, stops })
}
