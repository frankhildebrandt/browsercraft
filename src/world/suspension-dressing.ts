import { cableState, hangerTipState } from '../blocks/families/bridge-cable'
import { Block } from './block-ids'
import { trailKey, type TrailCell } from './graded-trail'
import type { Vec3 } from './grid'
import { suspendedRanges } from './suspension-trail'
import type { TrailMaterials } from './trail-engineering'
import { trailVerge } from './trail-verge'

/** Hang a continuous cable from towers and join it to the deck with fitted hanger tips. */
export function dressSuspension(path: readonly TrailCell[], style: TrailMaterials,
  cellAt: (x: number, z: number) => TrailCell | undefined, emit: (at: Vec3, block: number) => void) {
  const points = path.map(cell => cell.at)
  const center = new Set(points.map(([x, , z]) => trailKey(x, z)))
  const { bridge } = style
  for (const [start, end] of suspendedRanges(path)) for (let base = start; base < end; base += bridge.span + 1) {
    const stop = Math.min(end - 1, base + bridge.span)
    const sag = (index: number) => {
      const fraction = Math.max(0, Math.min(1, (index - base) / Math.max(1, stop - base)))
      const dip = Math.min(bridge.sag, (stop - base) * .11)
      return 4.5 + dip * (2 * fraction - 1) ** 2
    }
    for (let i = base; i <= stop; i++) {
      const [x, y, z] = points[i]
      const previousY = i > base ? points[i - 1][1] : y
      const nextY = i < stop ? points[i + 1][1] : y
      const before = Math.round(((previousY + y) * .5 + sag(i - .5)) * 4)
      const after = Math.round(((nextY + y) * .5 + sag(i + .5)) * 4)
      for (const [dx, dz] of trailVerge(points, i)) for (const side of [-1, 1]) {
        const edge = cellAt(x + dx * side, z + dz * side)
        if (edge?.work !== 'suspension' || edge.at[1] !== y || center.has(trailKey(edge.at[0], edge.at[2]))) continue
        const [ex, , ez] = edge.at
        const axis = dx ? 2 : 0
        const increasing = (points[i + 1]?.[axis] ?? points[i][axis]) > points[i][axis] ||
          (i === stop && points[i][axis] > (points[i - 1]?.[axis] ?? points[i][axis]))
        const { y: cableY, offset } = cableState(axis, increasing ? before : after, increasing ? after : before)
        const guard = y + (edge.stair === undefined ? 1 : 2)
        const tower = i === base || i === stop
        if (tower) {
          const crown = Math.floor(Math.max(before, after) / 4)
          for (let py = y + 1; py <= crown; py++) emit([ex, py, ez], style.beam)
          emit([ex, crown + 1, ez], Block.BridgeSaddle)
          emit([ex, crown + 2, ez], style.light)
          continue
        }
        if ((i - base) % bridge.hangerSpacing === 0) {
          const tip = cableY - 1
          for (let py = guard + 1; py < tip; py++) emit([ex, py, ez], bridge.hanger)
          if (tip > guard) emit([ex, tip, ez], bridge.tip + hangerTipState((before + after) / 8 - tip))
        }
        emit([ex, cableY, ez], bridge.cable + offset)
      }
    }
  }
}
