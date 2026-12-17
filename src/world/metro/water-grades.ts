import { METRO_INTERCHANGE_GENERATOR_VERSION, MIN_Y } from '../grid'
import { trailKey } from '../graded-trail'
import type { Terrain } from '../terrain'
import { distanceTo, openAir, railHeight } from './grades'
import { stationFootprint, type MetroLine, type MetroRailProfile, type MetroStop, type RailPoint } from './network'
import { rampEnvelope } from './rail-grade-envelope'
import { measureCircuit } from 'slop3.js/navigation/circuits'
import { METRO_WATER_BRIDGE_CLEARANCE, METRO_WATER_TUNNEL_COVER } from './water-clearance'
import { CLEARING_TUNNEL_COVER, inStarterClearing } from './clearing'
import type { CoveredStation } from './viaduct-stations'
import { lowerStairPlatform, lowerSubmergedTransfers } from './submerged-transfers'
import { crossingCeilings } from './track-crossings'

interface Ground extends Sounding {
  bed: number
}

interface Sounding {
  roof: number
  deck: number
}

interface Point extends Sounding {
  x: number
  z: number
  height: number
  open: boolean
  station?: MetroStop
}

interface WaterCircuit {
  track: RailPoint[]
  offsets: number[]
  points: Point[]
  bridges: Set<number>
}

/** Survey the swept tunnel shell at block resolution, including its overhang beyond each straight rail. */
function soundings(track: RailPoint[], radius: number, ground: (x: number, z: number) => Ground) {
  const { offsets, length } = measureCircuit(track)
  const seabed = Array.from({ length }, (): Sounding => ({ roof: Infinity, deck: -Infinity }))
  for (let i = 1; i < track.length; i++) {
    const [x, z] = track[i - 1], [ex, ez] = track[i]
    const start = offsets[i - 1], steps = offsets[i] - start
    const dx = Math.sign(ex - x), dz = Math.sign(ez - z)
    for (let u = -radius; u <= steps + radius; u++) {
      let roof = Infinity, deck = -Infinity
      for (let v = -radius; v <= radius; v++) {
        const cell = ground(x + u * dx + v * dz, z + u * dz + v * dx)
        if (cell.deck === -Infinity) continue
        roof = Math.min(roof, cell.roof)
        deck = Math.max(deck, cell.deck)
      }
      if (deck === -Infinity) continue
      for (let step = Math.max(0, u - radius); step <= Math.min(steps, u + radius); step++) {
        const point = seabed[(start + step) % length]
        point.roof = Math.min(point.roof, roof)
        point.deck = Math.max(point.deck, deck)
      }
    }
  }
  return { seabed, offsets }
}

/** Treat a continuous stretch of reserved ground or water as one crossing, even at the circuit seam. */
function waterRuns(points: readonly Point[]) {
  const origin = Math.max(0, points.findIndex(point => point.deck === -Infinity))
  const runs: number[][] = []
  let run: number[] | undefined
  for (let n = 0; n < points.length; n++) {
    const i = (origin + n) % points.length
    if (points[i].deck === -Infinity) {
      run = undefined
      continue
    }
    if (!run) runs.push(run = [])
    run.push(i)
  }
  return runs
}

function planWaterCircuit(line: MetroLine, track: RailPoint[], stations: readonly MetroStop[],
  ground: (x: number, z: number) => Ground, force = false, limits?: ReadonlyMap<number, number>): WaterCircuit | undefined {
  const radius = line.style === 2 ? 5 : 4
  const { seabed, offsets } = soundings(track, radius, ground)
  if (!force && seabed.every(point => point.deck === -Infinity)) return
  const platforms = stations.map(stop => ({ stop, area: stationFootprint(stop) }))
  const points = track.slice(1).flatMap(([ex, ez], i) => {
    const [sx, sz] = track[i], length = offsets[i + 1] - offsets[i]
    return Array.from({ length }, (_, step): Point => {
      const x = sx + step * Math.sign(ex - sx), z = sz + step * Math.sign(ez - sz)
      return { x, z, ...seabed[offsets[i] + step], height: railHeight(line, x, z), open: openAir(line, x, z),
        station: platforms.find(({ area }) => distanceTo(area, x, z) === 0)?.stop }
    })
  })
  const runs = waterRuns(points)
  if (!force && runs.every(run => run.every(i => points[i].open ? points[i].height >= points[i].deck : points[i].height <= points[i].roof))) return
  const ceiling = rampEnvelope(points, points.map(point => {
    const limit = limits?.get(trailKey(point.x, point.z)) ?? Infinity
    point.roof = Math.min(point.roof, limit)
    return Math.min(point.station?.rail[1] ?? Infinity, limit)
  }), 'ceiling')
  const floor = rampEnvelope(points, points.map(point => point.station?.rail[1] ?? -Infinity), 'floor')
  const tunnel = new Set<number>()
  const bridges = new Set<number>()
  // Two wet reaches separated by a short strip of land must use compatible approaches.
  let constrained: boolean
  do {
    constrained = false
    for (const run of runs) {
      if (tunnel.has(run[0]) || !run.some(i => points[i].deck > ceiling[i])) continue
      for (const i of run) {
        tunnel.add(i)
        ceiling[i] = Math.min(ceiling[i], points[i].roof)
      }
      constrained = true
    }
    if (constrained) rampEnvelope(points, ceiling, 'ceiling')
  } while (constrained)
  let adjusted: boolean
  do {
    adjusted = false
    for (const run of runs) {
      if (tunnel.has(run[0]) || bridges.has(run[0])) continue
      const needsDeck = run.some(i => points[i].roof < Math.max(MIN_Y + 2, floor[i]))
      const hasDeck = run.some(i => points[i].open && points[i].height >= points[i].deck - 2)
      if (!needsDeck && !hasDeck) continue
      for (const i of run) {
        bridges.add(i)
        floor[i] = Math.max(floor[i], points[i].deck)
      }
      adjusted = true
    }
    if (adjusted) rampEnvelope(points, floor, 'floor')
  } while (adjusted)
  return { track, offsets, points, bridges }
}

/** Lower the whole platform when there isn't enough track to descend into a required tunnel. */
function lowerCoastalPlatforms(circuits: readonly WaterCircuit[], covered: ReadonlyMap<MetroStop, CoveredStation>,
  stops: readonly MetroStop[], transfers?: Set<MetroStop>) {
  const platforms = new Map<MetroStop, number>()
  for (const { points, bridges } of circuits) {
    const ceiling = rampEnvelope(points, points.map((point, i) => bridges.has(i) ? Infinity : point.roof), 'ceiling')
    for (const [i, point] of points.entries()) {
      const { station } = point
      if (!station || (station.surface && !covered.has(station)) || station.straightStairs || station.sharedPlatform) continue
      if (station.transfer && !transfers) continue
      const height = Math.floor(Math.max(MIN_Y + 2, ceiling[i]))
      if (height < (platforms.get(station) ?? station.rail[1])) platforms.set(station, height)
    }
  }
  for (const [station, limit] of platforms) {
    if (station.platformStair !== undefined && transfers) {
      lowerStairPlatform(station, stops[station.platformStair], limit, transfers)
      platforms.set(station, station.rail[1])
      continue
    }
    const original = covered.get(station)
    const height = original ? Math.min(limit, original.height) : limit
    if (original) {
      delete station.surface
      delete station.viaduct
      station.entrance = original.entrance
      station.enclosedStairs = original.enclosedStairs
      station.straightStairs = original.straightStairs
      platforms.set(station, height)
    }
    station.rail[1] = height
    if (station.oppositeRail) station.oppositeRail[1] = height
    station.platform[1] = height + 1
  }
  return platforms
}

function waterProfile({ track, offsets, points, bridges }: WaterCircuit, ground: (x: number, z: number) => Ground,
  lowered: ReadonlyMap<MetroStop, number>) {
  const platforms = points.map(({ station, height }) => {
    if (!station) return
    // Keep the existing level boarding stretch. The neighboring ramps can keep their original grade.
    return lowered.get(station) ?? (height === station.rail[1] ? height : undefined)
  })
  const minimum = rampEnvelope(points, points.map((point, i) =>
    platforms[i] ?? (bridges.has(i) ? point.deck : -Infinity)), 'floor')
  const maximum = rampEnvelope(points, points.map((point, i) =>
    platforms[i] ?? (bridges.has(i) ? Infinity : point.roof)), 'ceiling')
  const heights = points.map((point, i) => {
    const level = Math.min(Math.max(point.height, minimum[i]), maximum[i])
    return Math.max(MIN_Y + 2, platforms[i] ?? level)
  })
  const isOpen = (i: number) => {
    if (bridges.has(i)) return true
    const point = points[i]
    if (point.station?.surface && heights[i] >= point.deck) return true
    if (point.deck !== -Infinity) return false
    if (heights[i] === point.height) return point.open
    const { bed } = ground(point.x, point.z)
    return heights[i] >= (point.open ? bed - 8 : bed + 2)
  }
  return track.slice(1).flatMap((to, i): MetroRailProfile[] => {
    const from = track[i], start = offsets[i], steps = offsets[i + 1] - start
    const daylight: [number, number][] = []
    const sampledHeights = []
    let changed = false
    for (let step = 0; step <= steps; step++) {
      const index = (start + step) % points.length
      const open = isOpen(index)
      changed ||= heights[index] !== points[index].height || open !== points[index].open
      sampledHeights.push(heights[index])
      if (!open) continue
      const last = daylight.at(-1)
      if (last?.[1] === step - 1) last[1] = step
      else daylight.push([step, step])
    }
    if (!changed) return []
    const level = sampledHeights[0]
    return [{ from, to, heights: sampledHeights.every(height => height === level) ? [level, level] : sampledHeights,
      daylight, authoritative: true }]
  })
}

/** Fit tunnels and bridges around water and the starter clearing with the same grade limits. */
export function finishWaterGrades(terrain: Terrain, lines: MetroLine[], stops: readonly MetroStop[],
  covered: ReadonlyMap<MetroStop, CoveredStation>) {
  const transfers = terrain.version >= METRO_INTERCHANGE_GENERATOR_VERSION ? lowerSubmergedTransfers(terrain, stops) : undefined
  for (const line of lines) {
    const cells = new Map<number, Ground>()
    const ground = (x: number, z: number) => {
      const key = trailKey(x, z)
      let value = cells.get(key)
      if (!value) {
        const bed = terrain.surface(x, z), water = terrain.waterlineAt(x, z)
        const clearing = inStarterClearing(terrain, x, z)
        const cover = clearing ? CLEARING_TUNNEL_COVER : METRO_WATER_TUNNEL_COVER
        value = bed < water || clearing
          ? { bed, roof: bed - cover, deck: Math.max(bed, water) + METRO_WATER_BRIDGE_CLEARANCE }
          : { bed, roof: Infinity, deck: -Infinity }
        cells.set(key, value)
      }
      return value
    }
    const stations = stops.filter(stop => stop.line === line.id)
    const tracks = [line.track, ...(line.reverse ? [line.reverse.track] : [])]
    const moved = stations.filter(stop => transfers?.has(stop))
    const crossings = transfers && crossingCeilings(line, lines.slice(0, line.id))
    const force = moved.length > 0 || crossings?.adjust
    const circuits = tracks.flatMap(track => planWaterCircuit(line, track, stations, ground, force, crossings?.limits) ?? [])
    if (!circuits.length) continue
    const lowered = lowerCoastalPlatforms(circuits, covered, stops, transfers)
    for (const stop of moved) lowered.set(stop, stop.rail[1])
    // Both directions must use the relocated platform height, even if only one approach meets the water.
    if (lowered.size && circuits.length < tracks.length) {
      for (const track of tracks) {
        if (circuits.some(circuit => circuit.track === track)) continue
        const circuit = planWaterCircuit(line, track, stations, ground, true, crossings?.limits)
        if (circuit) circuits.push(circuit)
      }
    }
    const changes = circuits.flatMap(circuit => waterProfile(circuit, ground, lowered))
    const replacement = new Map(changes.map(section => [section.from, section]))
    const originals = new Map(line.profile?.map(section => [section.from, section]))
    line.profile = tracks.flatMap(track => track.slice(0, -1).flatMap(from => replacement.get(from) ?? originals.get(from) ?? []))
  }
}
