import type { MetroLine, RailPoint } from '../../src/world/metro/network'
import { metroTimetable } from '../../src/world/metro/timetable'

/** Find a moving train at the given rail cell on the island's timetable. */
export function metroPassage(line: MetroLine, [x, z]: RailPoint) {
  const table = metroTimetable(line)
  let time = 0, distance = Infinity
  for (let t = 0; t < table.period; t += .025) {
    const { position: [wx, , wz], stop } = table.frame(0, t)
    if (stop !== undefined) continue
    const d = Math.hypot(wx - x - .5, wz - z - .5)
    if (d < distance) { time = t; distance = d }
  }
  return { time, distance }
}
