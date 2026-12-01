import type { Terrain } from '../terrain'
import type { MetroCrossing, MetroRise, RailPoint } from './network'

interface Reading { along: number; low: number; high: number }
export interface RidgeCorridor { near: RailPoint; far: RailPoint; tunnel: MetroRise; score: number }

/** Survey both tracks across an islet for a rock ridge between two lower, dry station sites. */
export function ridgeCorridors(terrain: Terrain, island: RailPoint, islands: readonly RailPoint[], axis: 0 | 1, offset: number,
  minimumRide: number) {
  const opposite = 1 - axis, span = Math.min(terrain.width, terrain.depth)
  const point = (along: number, across: number): RailPoint => axis === 0 ? [along, across] : [across, along]
  const step = Math.max(12, Math.round(span / 325))
  const radius = Math.round(span * .20 / step) * step
  const best: RidgeCorridor[] = []
  const maximumRide = Math.max(minimumRide * 3, Math.round(span * .15))
  function survey(readings: Reading[], lateral: number) {
    for (let first = 0; first < readings.length; first++) {
      const start = readings[first]
      let peak = first
      for (let end = first + 1; end < readings.length; end++) {
        const finish = readings[end], length = finish.along - start.along
        if (length > maximumRide) break
        if (readings[end - 1].low > readings[peak].low) peak = end - 1
        if (length < minimumRide || end - peak < 2 || peak - first < 2) continue
        const height = Math.max(start.high, finish.high) + 2
        const relief = readings[peak].low - height
        if (relief < 24) continue
        let left = peak, right = peak
        while (left > first && readings[left - 1].low >= height + 12) left--
        while (right < end && readings[right + 1].low >= height + 12) right++
        const roof = readings[right].along - readings[left].along
        if (roof < Math.max(40, length * .12) || readings[left].along - start.along < 30 ||
          finish.along - readings[right].along < 30) continue
        const score = Math.min(relief, 72) + Math.min(roof, 240) * .2 - Math.abs(start.high - finish.high) * .75 -
          Math.abs(lateral - island[opposite]) * .026 - length * .016
        if (best.length >= 24 && score <= best.at(-1)!.score) continue
        const [x, z] = point(readings[left].along, Math.min(lateral, lateral + offset) - 2)
        const [tx, tz] = point(readings[right].along, Math.max(lateral, lateral + offset) + 2)
        const area: MetroCrossing = [x, z, tx, tz]
        const corridor = { near: point(start.along, lateral), far: point(finish.along, lateral), tunnel: { area, height }, score }
        const same = best.findIndex(old => Math.abs(old.near[opposite] - lateral) < step &&
          Math.abs(old.near[axis] - start.along) < step * 2 && Math.abs(old.far[axis] - finish.along) < step * 2)
        if (same >= 0) {
          if (best[same].score >= score) continue
          best.splice(same, 1)
        }
        best.push(corridor)
        best.sort((a, b) => b.score - a.score)
        if (best.length > 24) best.pop()
      }
    }
  }
  for (let shift = -8; shift <= 8; shift++) {
    const lateral = Math.round(island[opposite] + shift * span / 85)
    let readings: Reading[] = []
    for (let d = -radius; d <= radius; d += step) {
      const along = Math.round(island[axis]) + d
      const [x, z] = point(along, lateral), [tx, tz] = point(along, lateral + offset)
      const dist = (center: RailPoint) => Math.hypot(center[0] - x, center[1] - z)
      const h = terrain.surface(x, z), other = terrain.surface(tx, tz)
      if (h <= terrain.waterlineAt(x, z) + 2 || other <= terrain.waterlineAt(tx, tz) + 2 ||
        islands.some(center => center !== island && dist(center) < dist(island))) {
        if (readings.length) survey(readings, lateral)
        readings = []
        continue
      }
      readings.push({ along, low: Math.min(h, other), high: Math.max(h, other) })
    }
    if (readings.length) survey(readings, lateral)
  }
  return best
}

/** Reject a sampled ridge when a ravine cuts through either tunnel roof between survey points. */
export function hasRockRoof(terrain: Terrain, ridge: RidgeCorridor, axis: 0 | 1, offset: number) {
  const { area, height } = ridge.tunnel
  for (let u = area[axis]; u <= area[axis + 2]; u++) for (const track of [0, offset]) {
    for (const edge of [-3, 0, 3]) {
      const across = ridge.near[1 - axis] + track + edge
      if ((axis === 0 ? terrain.surface(u, across) : terrain.surface(across, u)) < height + 8) return false
    }
  }
  return true
}
