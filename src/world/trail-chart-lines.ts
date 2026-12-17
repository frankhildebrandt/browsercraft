import { traceLines } from 'slop3.js/navigation/lines'
import { trailKey } from './graded-trail'
import type { Vec3 } from './grid'

export function trailChartLines(paths: readonly (readonly Vec3[])[]) {
  return traceLines(paths, ([x, , z]) => trailKey(x, z))
}
