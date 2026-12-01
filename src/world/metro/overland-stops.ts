import { METRO_COVERAGE_GENERATOR_VERSION, type Vec3 } from '../grid'
import { minimumRide } from './corridor-sites'
import { railMode } from './open-rail-mode'
import type { Terrain } from '../terrain'
import { lookoutName } from '../trail-lookout'
import type { MetroLine, MetroStop, RailPoint } from './network'
import { WIDE_METRO_TRACKS } from './network'
import { trySurfaceStation } from './surface-stations'

function insertStop(line: MetroLine, point: RailPoint, before: number, id: number, returning?: true) {
  line.track.splice(before, 0, point)
  const index = line.stops.findIndex(visit => visit.point >= before)
  for (const visit of line.stops) if (visit.point >= before) visit.point++
  line.stops.splice(index < 0 ? line.stops.length : index, 0, { id, point: before, returning })
}

/** Search a straight run on both directions of an already surfaced corridor. */
function overlandStop(terrain: Terrain, lines: MetroLine[], stops: MetroStop[], line: MetroLine) {
  if (!line.surface || line.reverse) return
  const { area: [minX, minZ, maxX, maxZ] } = line.surface
  const mid = [Math.round((minX + maxX) / 2), Math.round((minZ + maxZ) / 2)] as const
  const { axis, side } = stops[line.stops[0].id]
  const across = 1 - axis
  const offset = side * WIDE_METRO_TRACKS
  const returning = line.stops.findIndex(visit => visit.returning)
  if (returning <= 0) return
  const lastForward = line.stops[returning - 1].point
  const firstReturn = line.stops[returning].point
  const lastReturn = line.stops.at(-1)!.point
  const find = (u: number, v: number, start: number, end: number) => {
    for (let n = start + 1; n <= end; n++) {
      const [a, b] = [line.track[n - 1], line.track[n]]
      if (a[across] === v && b[across] === v && u > Math.min(a[axis], b[axis]) && u < Math.max(a[axis], b[axis])) return n
    }
  }
  const gap = terrain.version >= METRO_COVERAGE_GENERATOR_VERSION ? minimumRide(Math.max(terrain.width, terrain.depth)) : 0
  const baseName = lookoutName(terrain.biome)
  const name = stops.some(stop => stop.name === baseName) ? `${baseName} U${line.id + 1}` : baseName
  for (const delta of [0, -24, 24, -48, 48, -72, 72, -96, 96]) {
    const u = mid[axis] + delta
    for (const v of [mid[across], mid[across] - offset]) {
      const out = find(u, v, 0, lastForward)
      const back = find(u, v + offset, firstReturn, lastReturn)
      if (out === undefined || back === undefined) continue
      const point = (lateral: number): RailPoint => axis === 0 ? [u, lateral] : [lateral, u]
      const at = (lateral: number, height: number): Vec3 => {
        const [x, z] = point(lateral)
        return [x + .5, height, z + .5]
      }
      const platform = at(v + offset / 2, line.height + 1)
      const stop: MetroStop = {
        id: stops.length, line: line.id, name, hub: false, wide: true, axis, side, style: line.style,
        rail: at(v, line.height), oppositeRail: at(v + offset, line.height), platform, shaft: [...platform], entrance: [...platform],
      }
      if (stops.some(other => Math.hypot(other.rail[0] - stop.rail[0], other.rail[2] - stop.rail[2]) < gap)) continue
      if (!trySurfaceStation(terrain, lines, stops, stop, true)) continue
      insertStop(line, point(v + offset), back, stop.id, true)
      insertStop(line, point(v), out, stop.id)
      stops.push(stop)
      return
    }
  }
}

/** Reuse existing stops at grade and fill one suitable gap on each overland corridor. */
export function planSurfaceStations(terrain: Terrain, lines: MetroLine[], stops: MetroStop[], seed: number) {
  const mode = (id: number) => terrain.version >= METRO_COVERAGE_GENERATOR_VERSION ? railMode(seed, id) : 'mixed'
  for (const stop of stops) {
    const exposure = mode(stop.line)
    if (exposure !== 'underground') trySurfaceStation(terrain, lines, stops, stop, undefined, exposure === 'overground')
  }
  for (const line of lines) {
    if (mode(line.id) === 'underground') continue
    if (!line.surfaceStations?.length) overlandStop(terrain, lines, stops, line)
  }
}
