import type { MetroCrossing, MetroLine, RailPoint } from './network'

/** Split a straight rail and keep all visits in travel order on this circuit. */
export function insertStop(line: Pick<MetroLine, 'track' | 'stops'>, point: RailPoint, before: number, id: number, returning?: true) {
  line.track.splice(before, 0, point)
  const index = line.stops.findIndex(visit => visit.point >= before)
  for (const visit of line.stops) if (visit.point >= before) visit.point++
  line.stops.splice(index < 0 ? line.stops.length : index, 0, { id, point: before, returning })
}

type Interval = [from: number, to: number]
interface Circuit { track: readonly RailPoint[]; offsets: number[]; length: number }
export interface RailWindows { spans: Interval[]; circumference: number }

/** Measure intervals on the actual closed track, including its curves and return track. */
export function measureCircuit(track: readonly RailPoint[]): Circuit {
  const offsets = [0]
  for (let i = 1; i < track.length; i++) offsets.push(offsets[i - 1] +
    Math.abs(track[i][0] - track[i - 1][0]) + Math.abs(track[i][1] - track[i - 1][1]))
  return { track, offsets, length: offsets.at(-1)! }
}

export function railWindows(circuits: Circuit[], area: MetroCrossing, clearance = 0): RailWindows[] {
  return circuits.map(({ track, offsets, length }) => {
    const spans: Interval[] = []
    for (let i = 1; i < track.length; i++) {
      const from = track[i - 1], to = track[i], axis = from[0] === to[0] ? 1 : 0, across = 1 - axis
      if (from[across] < area[across] - clearance || from[across] > area[across + 2] + clearance) continue
      const low = Math.max(Math.min(from[axis], to[axis]), area[axis] - clearance)
      const high = Math.min(Math.max(from[axis], to[axis]), area[axis + 2] + clearance)
      if (low > high) continue
      const a = offsets[i - 1] + Math.abs(low - from[axis]), b = offsets[i - 1] + Math.abs(high - from[axis])
      spans.push([Math.min(a, b), Math.max(a, b)])
    }
    return { spans, circumference: length }
  })
}

/** Return the shortest ride in either direction between two occupied sections of the same circuit. */
export function railGap(station: RailWindows[], other: RailWindows[]) {
  let nearest = Infinity
  for (const [i, { spans, circumference }] of station.entries()) {
    for (const [a, b] of spans) for (const [c, d] of other[i].spans) {
      nearest = Math.min(nearest, Math.max(0, c - b, a - d), a + circumference - d, c + circumference - b)
    }
  }
  return nearest
}
