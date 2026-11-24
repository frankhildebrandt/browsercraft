import { trailKey, type TrailCell } from './graded-trail'
import type { Vec3 } from './grid'
import { dressSuspension } from './suspension-dressing'
import { suspendedRanges } from './suspension-trail'
import type { TrailMaterials } from './trail-engineering'
import { trailVerge } from './trail-verge'

/** Put cables only over contiguous straight deck with space at both edges for towers. */
export function dressSuspensionDeck(path: readonly TrailCell[], style: TrailMaterials,
  cellAt: (x: number, z: number) => TrailCell | undefined, emit: (at: Vec3, block: number) => void) {
  const points = path.map(cell => cell.at)
  const center = new Set(points.map(([x, , z]) => trailKey(x, z)))
  const spans: (readonly TrailCell[])[] = []
  const edgeAt = (x: number, z: number, floor: number) => {
    const edge = cellAt(x, z)
    if (edge?.work === 'suspension' && edge.at[1] === floor && !center.has(trailKey(x, z))) return edge
  }
  for (const [start, end] of suspendedRanges(path)) {
    let first = start
    let axis: number | undefined
    const finish = (stop: number) => {
      if (stop - first >= 5) spans.push(path.slice(first, stop))
    }
    for (let i = start; i < end; i++) {
      const [x, y, z] = points[i]
      const verges = trailVerge(points, i)
      let pairedAxis: number | undefined
      for (const [dx, dz] of verges) {
        const left = edgeAt(x - dx, z - dz, y), right = edgeAt(x + dx, z + dz, y)
        for (const edge of [left, right]) {
          if (!edge) continue
          const [ex, , ez] = edge.at
          emit([ex, y + (edge.stair === undefined ? 1 : 2), ez], style.bridge.guard)
        }
        if (verges.length === 1 && left && right) pairedAxis = dx ? 2 : 0
      }
      if (pairedAxis === undefined || pairedAxis !== axis) {
        finish(i)
        first = pairedAxis === undefined ? i + 1 : i
      }
      axis = pairedAxis
    }
    finish(end)
  }
  for (const span of spans) dressSuspension(span, style, cellAt, emit)
}
