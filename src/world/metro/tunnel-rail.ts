import type { Terrain } from '../terrain'
import { trailKey } from '../graded-trail'
import { WATERLINE } from '../ocean'
import { areaGap, CROSSING_SEPARATION } from './grades'
import { SEA_TUNNEL_HEIGHT } from './island-crossings'
import type { MetroCrossing, MetroLine, MetroRailProfile, MetroStop } from './network'
import { rampEnvelope } from './rail-grade-envelope'
import { surveyTrack, type SurveyPoint } from './rail-survey'
import { alignRunningGrade } from './running-grade'

/** Leave rock above the full tunnel shell, including below cut paths and across the ends of a turn. */
function roofLimit(terrain: Terrain, ceilings: Map<number, number>, a: SurveyPoint, b: SurveyPoint) {
  const radius = 5, cover = 8
  let lowest = Infinity
  for (let x = Math.floor(Math.min(a.x, b.x)) - radius; x <= Math.ceil(Math.max(a.x, b.x)) + radius; x++) {
    for (let z = Math.floor(Math.min(a.z, b.z)) - radius; z <= Math.ceil(Math.max(a.z, b.z)) + radius; z++) {
      const key = trailKey(x, z)
      let ceiling = ceilings.get(key)
      if (ceiling === undefined) {
        const ground = terrain.surface(x, z)
        ceiling = Math.min(ground - cover, (terrain.dockTrailAt(x, z)?.at[1] ?? Infinity) - cover,
          ground < WATERLINE ? SEA_TUNNEL_HEIGHT : Infinity)
        ceilings.set(key, ceiling)
      }
      lowest = Math.min(lowest, ceiling)
    }
  }
  return lowest
}

/** Join mountain platforms under rock without dropping back to the default tunnel floor between them. */
export function planTunnelRail(terrain: Terrain, line: MetroLine, locked: MetroCrossing[],
  stations: { area: MetroCrossing; stop: MetroStop }[], seed: number): MetroRailProfile[] {
  const reservations = locked.concat(line.crossings ?? [])
  const floor = line.height - line.id * CROSSING_SEPARATION
  const tracks = [line.track, ...(line.reverse ? [line.reverse.track] : [])]
  return tracks.flatMap(track => {
    const { circuit, sections } = surveyTrack(terrain, line, track, reservations, stations, false, seed)
    if (!circuit.some(p => p.fixed !== undefined)) {
      return sections.map(({ from, to }) => ({ from, to, heights: [floor, floor], daylight: [] }))
    }
    const alignment = alignRunningGrade(circuit, circuit.map(p => p.fixed))
    for (const [i, p] of circuit.entries()) p.height = Math.min(alignment[i], p.ceiling ?? Infinity)
    const ceilings = new Map<number, number>()
    for (const { samples } of sections) for (let i = 1; i < samples.length; i++) {
      const a = samples[i - 1], b = samples[i]
      const span: MetroCrossing = [Math.min(a.x, b.x), Math.min(a.z, b.z), Math.max(a.x, b.x), Math.max(a.z, b.z)]
      if (line.crossings?.some(box => areaGap(box, span) === 0)) {
        a.height = b.height = floor
        continue
      }
      if (Math.max(a.height, b.height) <= Math.min(a.base, b.base)) continue
      const limit = Math.max(Math.min(a.base, b.base), roofLimit(terrain, ceilings, a, b))
      a.height = Math.min(a.height, limit)
      b.height = Math.min(b.height, limit)
    }
    const heights = rampEnvelope(circuit, circuit.map(p => p.height), 'ceiling')
    circuit.forEach((p, i) => { p.height = heights[i] })
    return sections.map(({ from, to, samples }) => ({ from, to, heights: samples.map(p => p.height), daylight: [] }))
  })
}
