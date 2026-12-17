import { trailKey } from '../graded-trail'
import { CROSSING_SEPARATION, railHeight, trackBounds } from './grades'
import { type MetroLine, type RailPoint, WIDE_METRO_TRACKS } from './network'

function railIntersections(a: MetroLine, b: MetroLine) {
  const other = trackBounds(b)
  const hits: RailPoint[] = []
  for (const [left, top, right, bottom] of trackBounds(a)) {
    for (const [x, z, endX, endZ] of other) {
      if ((left === right) === (x === endX)) continue
      if (left > endX || right < x || top > endZ || bottom < z) continue
      hits.push([Math.max(left, x), Math.max(top, z)])
    }
  }
  return hits
}

/** Leave room below the finished upper rail, even when a coastal approach changes its height. */
export function crossingCeilings(line: MetroLine, earlier: readonly MetroLine[]) {
  const limits = new Map<number, number>()
  let adjust = false
  for (const other of earlier) for (const [x, z] of railIntersections(other, line)) {
    const height = railHeight(other, x, z) - CROSSING_SEPARATION
    adjust ||= railHeight(line, x, z) > height
    const key = trailKey(x, z)
    limits.set(key, Math.min(limits.get(key) ?? Infinity, height))
  }
  return { limits, adjust }
}

/** One junction per bundle of intersecting rails, including the inside of a bend. */
export function trackCrossings(a: MetroLine, b: MetroLine) {
  const hits = railIntersections(a, b)
  const crossings: RailPoint[] = []
  while (hits.length) {
    const [x, z] = hits.pop()!
    let left = x, right = x, top = z, bottom = z
    for (let i = hits.length - 1; i >= 0; i--) {
      const [u, v] = hits[i]
      if (Math.max(Math.abs(x - u), Math.abs(z - v)) > WIDE_METRO_TRACKS * 2) continue
      hits.splice(i, 1)
      left = Math.min(left, u)
      right = Math.max(right, u)
      top = Math.min(top, v)
      bottom = Math.max(bottom, v)
    }
    crossings.push([Math.round((left + right) / 2), Math.round((top + bottom) / 2)])
  }
  return crossings
}

/** Walk the opposite track backwards from the same station. Turnaround loops have no platform pair. */
export function* pairedRuns(line: MetroLine) {
  const { track, reverse, stops } = line
  const back = reverse ?? line
  const origin = back.stops.find(s => s.id === stops[0].id && s.returning)!.point
  const end = reverse ? track.length - 1 : stops[stops.findIndex(s => s.returning) - 1].point
  const period = back.track.length - 1
  for (let i = 1; i <= end; i++) {
    const returning = (origin - i + period) % period + 1
    const a = track[i - 1], b = track[i], c = back.track[returning], d = back.track[returning - 1]
    const axis = a[0] === b[0] ? 1 : 0
    const v = a[1 - axis], offset = c[1 - axis] - v
    if (Math.abs(offset) !== WIDE_METRO_TRACKS || d[1 - axis] !== c[1 - axis]) continue
    const min = Math.max(Math.min(a[axis], b[axis]), Math.min(c[axis], d[axis]))
    const max = Math.min(Math.max(a[axis], b[axis]), Math.max(c[axis], d[axis]))
    const side = offset > 0 ? 1 : -1
    yield { axis, side, v, min, max, outward: i, returning } as const
  }
}
