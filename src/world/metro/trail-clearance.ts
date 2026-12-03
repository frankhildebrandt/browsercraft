import { trailKey, type TrailCell } from '../graded-trail'
import type { Terrain } from '../terrain'
import type { MetroCrossing } from './network'
import { rampEnvelope } from './rail-grade-envelope'
import type { SurveyPoint } from './rail-survey'

export const TRAIL_VIADUCT_CLEARANCE = 6
const tunnelCover = 9

/** Survey the widest tunnel shell and the narrower viaduct deck at their full block footprints. */
export function railTrailLevels(terrain: Terrain, [a, b, c, d]: MetroCrossing, dock?: ReadonlyMap<number, TrailCell>) {
  let floor = -Infinity, roof = Infinity
  for (let x = Math.ceil(a) - 5; x <= Math.floor(c) + 5; x++) for (let z = Math.ceil(b) - 5; z <= Math.floor(d) + 5; z++) {
    const path = terrain.dockTrailAt(x, z)
    const cell = path === undefined ? dock?.get(trailKey(x, z)) : path
    if (cell === undefined) continue
    const y = cell?.at[1] ?? terrain.surface(x, z) + 2
    roof = Math.min(roof, y)
    if (cell?.work !== 'tunnel' && x >= Math.ceil(a) - 2 && x <= Math.floor(c) + 2 &&
      z >= Math.ceil(b) - 2 && z <= Math.floor(d) + 2) floor = Math.max(floor, y)
  }
  return { floor, roof }
}

/** Raise a daylight crossing within the approach's grade limits, or carry the path over a buried tunnel. */
export function fitTrailCrossings(circuit: SurveyPoint[]) {
  const heights = circuit.map(point => point.fixed ?? Math.max(point.height, point.minimum, point.base))
  const platformFloors = rampEnvelope(circuit, circuit.map(point => point.fixed ?? -Infinity), 'floor')
  const floors = circuit.map((point, i) => {
    if (point.enclosed || point.pathRoof === undefined) return -Infinity
    const plannedOpen = Math.max(point.height, point.minimum) >= point.sky
    const elevatedApproach = platformFloors[i] > point.pathRoof - tunnelCover
    if (!elevatedApproach && !(plannedOpen && point.path !== undefined)) return -Infinity
    return Math.max(point.sky, (point.path ?? -Infinity) + TRAIL_VIADUCT_CLEARANCE)
  })
  const existingLimits = circuit.map(point => Math.min(point.fixed ?? Infinity, point.ceiling ?? Infinity))
  const roofs = circuit.map(() => Infinity)
  let limits = rampEnvelope(circuit, [...existingLimits], 'ceiling')
  let constrained: boolean
  do {
    constrained = false
    for (const [i, point] of circuit.entries()) {
      if (floors[i] > limits[i]) {
        floors[i] = -Infinity
        constrained = true
      }
      if (point.pathRoof === undefined || point.fixed !== undefined || floors[i] > -Infinity ||
        point.path === undefined && !point.enclosed && Math.max(point.height, point.minimum) >= point.sky) continue
      const roof = point.pathRoof - tunnelCover
      if (roof < roofs[i]) {
        roofs[i] = roof
        constrained = true
      }
      point.tunnel = true
    }
    if (constrained) {
      limits = rampEnvelope(circuit, existingLimits.map((ceiling, i) => Math.min(ceiling, roofs[i])), 'ceiling')
    }
  } while (constrained)
  const approaches = rampEnvelope(circuit, floors, 'floor')
  rampEnvelope(circuit, roofs, 'ceiling')
  const crossings = new Map<SurveyPoint, number>()
  for (const [i, point] of circuit.entries()) {
    const height = point.fixed ?? Math.min(roofs[i], Math.max(heights[i], approaches[i]))
    if (height !== heights[i] || point.path !== undefined && point.tunnel) crossings.set(point, height)
  }
  return crossings
}
