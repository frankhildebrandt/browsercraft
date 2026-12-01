import { METRO_RAMP_RUN } from './grades'

/** Carry each elevation limit forward and backward, including around the closing turn of the circuit. */
export function rampEnvelope(points: readonly { x: number; z: number }[], limits: number[], bound: 'floor' | 'ceiling', run = METRO_RAMP_RUN) {
  const n = points.length
  for (const dir of [1, -1]) {
    let prev = dir === 1 ? n - 1 : 0
    for (let j = 0; j < n * 2; j++) {
      const i = dir === 1 ? j % n : n - 1 - j % n
      const rise = Math.hypot(points[prev].x - points[i].x, points[prev].z - points[i].z) / run
      limits[i] = bound === 'floor' ? Math.max(limits[i], limits[prev] - rise) : Math.min(limits[i], limits[prev] + rise)
      prev = i
    }
  }
  return limits
}
