import type { Terrain } from '../terrain'
import type { RailPoint } from './network'

/** Keep full-sized stations apart, including the two terminals on a small island. */
export function minimumRide(span: number) {
  return Math.max(64, Math.min(140, Math.round(span / 4)), Math.round(span / 28))
}

/** Survey dry ground near each planned stop, preferring level ground on the corridor. */
export function countrysideSites(terrain: Terrain, land: readonly RailPoint[], axis: 0 | 1, along: number, across: number,
  spacing: number, sample: number, occupied: readonly RailPoint[], gap: number) {
  const other = 1 - axis
  const withinSlot = (point: RailPoint) => Math.abs(point[axis] - along) <= Math.max(spacing * .55, sample) &&
    occupied.every(existing => Math.abs(point[axis] - existing[axis]) >= gap)
  const survey = land.filter(withinSlot).map(point => {
    const [x, z] = point
    const heights = [[-16, -10], [-16, 10], [16, -10], [16, 10]].map(([u, v]) =>
      axis === 0 ? terrain.surface(x + u, z + v) : terrain.surface(x + v, z + u))
    const relief = Math.max(...heights) - Math.min(...heights)
    return { point, score: Math.abs(point[axis] - along) * 1.5 + Math.abs(point[other] - across) + Math.min(relief, 30) * 4 }
  }).sort((a, b) => a.score - b.score)
  const n = Math.min(24, Math.max(6, Math.round(sample / 3)))
  return survey.slice(0, 18).flatMap(({ point: [x, z] }) =>
    ([[x, z], [x - n, z], [x + n, z], [x, z - n], [x, z + n]] as RailPoint[]).filter(withinSlot))
}
