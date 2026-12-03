import type { Terrain } from '../terrain'
import { METRO_RIGHT_OF_WAY_GENERATOR_VERSION } from '../grid'
import type { TrailCell } from '../graded-trail'
import { WATERLINE } from '../ocean'
import { distanceTo, railHeight } from './grades'
import { planIslandCrossings } from './island-crossings'
import { rampEnvelope } from './rail-grade-envelope'
import type { MetroCrossing, MetroLine, MetroStop, RailPoint } from './network'
import { railTrailLevels } from './trail-clearance'

const interval = 8
export const METRO_STATION_GRADE_MARGIN = 8

export interface SurveyPoint {
  x: number
  z: number
  ground: number
  sky: number
  base: number
  district: number
  seabed?: number
  coastalHeight?: number
  ceiling?: number
  fixed?: number
  minimum: number
  path?: number
  pathRoof?: number
  enclosed: boolean
  height: number
  tunnel: boolean
}
export interface TrackSurvey {
  circuit: SurveyPoint[]
  sections: { from: RailPoint; to: RailPoint; length: number; samples: SurveyPoint[] }[]
}

function pathFloor(terrain: Terrain, x: number, z: number, axis: number) {
  let floor: number | undefined
  for (let u = -interval / 2; u <= interval / 2; u++) for (let v = -3; v <= 3; v++) {
    const tx = x + (axis === 0 ? u : v), tz = z + (axis === 0 ? v : u)
    const cell = terrain.dockTrailAt(tx, tz)
    if (cell !== undefined && cell?.work !== 'tunnel') {
      floor = Math.max(floor ?? -Infinity, cell?.at[1] ?? terrain.surface(tx, tz) + 2)
    }
  }
  return floor
}

/** Sample natural ground once. Both ends of a turn share an elevation, including at the circuit seam. */
export function surveyTrack(terrain: Terrain, line: MetroLine, track: RailPoint[], locked: MetroCrossing[],
  stations: { area: MetroCrossing; stop: MetroStop }[], overground: boolean, seed: number,
  dock?: ReadonlyMap<number, TrailCell>): TrackSurvey {
  const circuit: SurveyPoint[] = [], sections: TrackSurvey['sections'] = []
  const rightOfWay = terrain.version >= METRO_RIGHT_OF_WAY_GENERATOR_VERSION
  const period = Math.max(420, Math.min(1150, Math.max(terrain.width, terrain.depth) / 2))
  const sampleAt = (x: number, z: number, axis: number): SurveyPoint => {
    const px = Math.round(x), pz = Math.round(z)
    const natural = terrain.surface(px, pz), water = terrain.waterlineAt(px, pz)
    const ground = Math.max(natural, water), base = railHeight(line, x, z)
    const station = stations.find(({ area }) => distanceTo(area, x, z) <= METRO_STATION_GRADE_MARGIN)
    const enclosed = (!!station && !station.stop.surface) || locked.some(area => distanceTo(area, x, z) <= interval)
    const fixed = station?.stop.rail[1] ?? (enclosed ? base : undefined)
    const phase = ((x + z + (seed >>> 0) % 1783) / period) % 1
    const district = 2 * Math.abs(Math.abs(phase) - .5)
    const sky = natural < water ? water + 2 : natural - (overground ? 8 : 5)
    const ceiling = line.ridgeTunnel && distanceTo(line.ridgeTunnel.area, x, z) === 0 ? line.ridgeTunnel.height : undefined
    return { x, z, ground, base, sky, fixed, enclosed, district, ceiling,
      seabed: natural < water && water === WATERLINE ? natural : undefined, path: rightOfWay ? undefined : pathFloor(terrain, px, pz, axis),
      minimum: station?.stop.viaduct ? station.stop.rail[1] : -Infinity, height: base, tunnel: enclosed }
  }
  for (let i = 1; i < track.length; i++) {
    const from = track[i - 1], to = track[i]
    const length = Math.abs(to[0] - from[0]) + Math.abs(to[1] - from[1])
    const intervals = Math.ceil(length / interval)
    const samples: SurveyPoint[] = []
    for (let j = 0; j <= intervals; j++) {
      if (j === 0 && circuit.length) samples.push(circuit.at(-1)!)
      else if (i === track.length - 1 && j === intervals) samples.push(circuit[0])
      else {
        const sample = sampleAt(from[0] + (to[0] - from[0]) * j / intervals,
          from[1] + (to[1] - from[1]) * j / intervals, from[0] === to[0] ? 1 : 0)
        circuit.push(sample)
        samples.push(sample)
      }
    }
    if (rightOfWay) for (let j = 1; j < samples.length; j++) {
      const a = samples[j - 1], b = samples[j]
      const span: MetroCrossing = [Math.min(a.x, b.x), Math.min(a.z, b.z), Math.max(a.x, b.x), Math.max(a.z, b.z)]
      const { floor, roof } = railTrailLevels(terrain, span, dock)
      for (const point of [a, b]) {
        if (Number.isFinite(floor)) point.path = Math.max(point.path ?? -Infinity, floor)
        if (Number.isFinite(roof)) point.pathRoof = Math.min(point.pathRoof ?? Infinity, roof)
      }
    }
    sections.push({ from, to, length, samples })
  }
  // Carry an elevated platform's approach along its own rails, even when they bend back past another line.
  if (circuit.some(point => Number.isFinite(point.minimum))) {
    const grades = rampEnvelope(circuit, circuit.map(p => p.minimum), 'floor')
    circuit.forEach((point, i) => { point.minimum = grades[i] })
  }
  if (line.kind === 'islands') planIslandCrossings(circuit)
  return { circuit, sections }
}
