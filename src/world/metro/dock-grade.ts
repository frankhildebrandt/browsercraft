import { architectureDirections } from '../../blocks/geometry'
import { Block } from '../block-ids'
import type { TrailCell } from '../graded-trail'
import type { Vec3 } from '../grid'
import type { RailPoint } from './network'

function expand(corners: RailPoint[]) {
  const route = [corners[0]]
  for (const [x, z] of corners.slice(1)) {
    let [px, pz] = route.at(-1)!
    while (px !== x || pz !== z) {
      px += Math.sign(x - px)
      pz += Math.sign(z - pz)
      route.push([px, pz])
    }
  }
  return route
}

function grade(route: RailPoint[], start: number, end: number, natural: (x: number, z: number) => number | undefined,
  valid: (cell: TrailCell) => boolean): TrailCell[] | undefined {
  if (start > end) return grade([...route].reverse(), end, start, natural, valid)?.reverse()
  const rise = end - start
  if (rise > route.length - 2) return
  const heights = route.map(([x, z]) => natural(x, z))
  if (heights.some(height => height === undefined)) return
  type Step = { cost: number; cell?: TrailCell; previous?: Step }
  let states: (Step | undefined)[] = [{ cost: 0 }]
  for (const [i, [x, z]] of route.entries()) {
    const next = route[i + 1], previous = route[i - 1]
    const direction = next && previous && i < route.length - 2
      ? architectureDirections.findIndex(([dx, dz]) => x - previous[0] === dx && z - previous[1] === dz && next[0] - x === dx && next[1] - z === dz)
      : -1
    const layer: typeof states = []
    const nativeY = heights[i]!
    for (const [level, state] of states.entries()) {
      const floor = start + level
      if (!state || Math.abs(floor - nativeY) > 18) continue
      for (const step of [0, 1]) {
        if (step && (direction < 0 || level === rise)) continue
        const cell: TrailCell = { at: [x, floor, z], nativeY, stair: step ? Block.StoneStairs + direction : undefined }
        const cost = state.cost + Math.abs(floor - nativeY) * .55
        if (!valid(cell) || cost >= (layer[level + step]?.cost ?? Infinity)) continue
        layer[level + step] = { cost, cell, previous: state }
      }
    }
    if (!layer.length) return
    states = layer
  }
  const final = states[rise]
  if (!final) return
  const cells: TrailCell[] = []
  for (let step: Step | undefined = final; step?.cell; step = step.previous) cells.push(step.cell)
  return cells.reverse()
}

/** Cut a short stair approach through a bank, with flat corners and landings at both ends. */
export function gradeDockAccess(start: Vec3, end: Vec3, axis: 0 | 1, natural: (x: number, z: number) => number | undefined,
  valid: (cell: TrailCell) => boolean) {
  const [x, y, z] = start, [ex, ey, ez] = end
  const candidates: { cells: TrailCell[]; cost: number }[] = []
  const pivots = new Set([z, ...[2, 5, 8, 12, 18, 23, 30, 42].map(bend => z - bend), ez + 2, ez + 4, ez + 7, ez + 11])
  const approaches: RailPoint[][] = []
  for (const pivot of pivots) {
    if (axis === 1 && pivot <= ez) continue
    approaches.push(axis === 1 ? [[x, z], [x, pivot], [ex, pivot], [ex, ez]]
      : [[x, z], [x, pivot], [Math.max(x, ex + 3), pivot], [Math.max(x, ex + 3), ez], [ex, ez]])
  }
  for (const corners of approaches) {
    const route = expand(corners)
    if (new Set(route.map(point => point.join(','))).size !== route.length) continue
    const cells = grade(route, y, ey, natural, valid)
    if (cells) candidates.push({ cells, cost: cells.length + cells.reduce((cost, cell) => cost + Math.abs(cell.at[1] - cell.nativeY!) * .55, 0) })
  }
  return candidates.sort((a, b) => a.cost - b.cost)[0]?.cells
}
