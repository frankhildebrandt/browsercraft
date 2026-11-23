import { SIZE } from './grid'
import { WATERLINE } from './ocean'

const MISSING = -32768
export const SUBMERGED_EDGE = WATERLINE - 5

export interface OverviewEdges {
  step: number
  side: number
  rows: number
  eastWest: Int16Array<ArrayBuffer>
  northSouth: Int16Array<ArrayBuffer>
}

/** Keep the vertices actually used on chunk lines so the next LOD can meet the same triangles. */
export function overviewEdges(used: Int32Array, heights: Int16Array, side: number, step: number, rows = side): OverviewEdges {
  const jump = SIZE / step
  const columns = Math.floor((side - 1) / jump) + 1
  const lines = Math.floor((rows - 1) / jump) + 1
  const eastWest = new Int16Array(side * lines)
  const northSouth = new Int16Array(rows * columns)
  const heightAt = (i: number) => used[i] < 0 ? MISSING : Math.max(SUBMERGED_EDGE, heights[i] + 1)
  for (let line = 0; line < lines; line++) {
    for (let t = 0; t < side; t++) eastWest[line * side + t] = heightAt(line * jump * side + t)
  }
  for (let line = 0; line < columns; line++) {
    for (let t = 0; t < rows; t++) northSouth[line * rows + t] = heightAt(t * side + line * jump)
  }
  return { step, side, rows, eastWest, northSouth }
}

/** Interpolate between adjacent rendered vertices on an overview chunk edge. */
export function overviewEdgeHeight(edges: OverviewEdges, x: number, z: number): number {
  const horizontal = z % SIZE === 0
  const line = (horizontal ? z : x) / SIZE
  const samples = horizontal ? edges.eastWest : edges.northSouth
  const t = (horizontal ? x : z) / edges.step
  const length = horizontal ? edges.side : edges.rows
  const at = (i: number) => samples[line * length + i]
  let a = Math.floor(t), b = Math.ceil(t)
  // Every rendered tile has at most one omitted midpoint along an edge.
  const first = Math.floor(t / (SIZE / edges.step)) * (SIZE / edges.step)
  const last = Math.min(length - 1, first + SIZE / edges.step)
  while (a > first && at(a) === MISSING) a--
  while (b < last && at(b) === MISSING) b++
  const low = at(a) === MISSING ? SUBMERGED_EDGE : at(a)
  const high = at(b) === MISSING ? SUBMERGED_EDGE : at(b)
  return a === b ? low : low + (high - low) * (t - a) / (b - a)
}
