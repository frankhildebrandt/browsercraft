import { WATERLINE } from '../ocean'
import { rampEnvelope } from './rail-grade-envelope'
import type { SurveyPoint } from './rail-survey'

const deck = WATERLINE + 9
export const SEA_TUNNEL_HEIGHT = WATERLINE - 13
const approach = 80
const run = (a: SurveyPoint, b: SurveyPoint) => Math.hypot(a.x - b.x, a.z - b.z)

/** Choose one structure from shore to shore. Keep the landfalls level as the tracks enter the coastal slopes. */
export function planIslandCrossings(points: SurveyPoint[]) {
  const land = points.findIndex(p => p.seabed === undefined)
  if (land < 0 || !points.some(p => p.seabed !== undefined)) return
  const n = points.length, at = (i: number) => points[(i + land + n) % n]
  const ceilings = rampEnvelope(points, points.map(p => Math.min(deck, p.fixed ?? Infinity, p.ceiling ?? Infinity)), 'ceiling')
  for (let i = 1; i < n; i++) {
    if (at(i).seabed === undefined) continue
    const start = i
    let length = 0, depth = 0, highApproach = false, clear = true
    while (i < n && at(i).seabed !== undefined) {
      const point = at(i)
      length += run(at(i - 1), point)
      depth = Math.max(depth, WATERLINE - point.seabed!)
      if (Math.max(point.base, point.minimum) >= deck) highApproach = true
      if (point.enclosed || ceilings[(i + land) % n] < deck || (point.path ?? -Infinity) + 6 > deck) clear = false
      i++
    }
    if (length < 24) continue
    const a = at(start), b = at(i - 1)
    const straight = a.x === b.x || a.z === b.z
    const bridge = clear && (highApproach || straight && (depth <= 80 || length <= 850))
    const height = bridge ? deck : SEA_TUNNEL_HEIGHT
    for (let j = start; j < i; j++) {
      at(j).coastalHeight = height
      if (!bridge) at(j).enclosed = true
    }
    for (const dir of [-1, 1]) {
      let prev = dir === 1 ? i - 1 : start, inland = 0
      for (let j = prev + dir; inland < approach; j += dir) {
        const point = at(j)
        if (point.seabed !== undefined || point.fixed !== undefined) break
        inland += run(at(prev), point)
        const limit = height + inland / 8
        point.ceiling = Math.min(point.ceiling ?? Infinity, limit)
        if (bridge) point.coastalHeight = Math.min(point.ground + 9, limit)
        prev = j
      }
    }
  }
}
