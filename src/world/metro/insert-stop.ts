import type { MetroLine, RailPoint } from './network'

/** Split a straight rail and keep all visits in travel order on this circuit. */
export function insertStop(line: Pick<MetroLine, 'track' | 'stops'>, point: RailPoint, before: number, id: number, returning?: true) {
  line.track.splice(before, 0, point)
  const index = line.stops.findIndex(visit => visit.point >= before)
  for (const visit of line.stops) if (visit.point >= before) visit.point++
  line.stops.splice(index < 0 ? line.stops.length : index, 0, { id, point: before, returning })
}
