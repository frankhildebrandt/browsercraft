import type { TrailCell, TrailRow } from './graded-trail'
import type { Vec3 } from './grid'
import type { TrailStyle } from './trail-survey-style'

interface Candidate {
  readonly row: TrailRow
  readonly cost: number
  score: number
  previous?: Candidate
}

/** Consider both sides of the centerline so a narrow tread can go around a ledge. */
export function trailWidths(center: Vec3, lanes: readonly (TrailCell | undefined)[], style: TrailStyle): Candidate[] {
  const options = lanes.length === 4 ? [
    lanes,
    lanes.slice(0, 3),
    lanes.slice(0, 2),
    lanes.slice(1, 3),
  ] : [
    lanes,
    style.side > 0 ? lanes.slice(1) : lanes.slice(0, -1),
    style.side > 0 ? lanes.slice(0, -1) : lanes.slice(1),
    lanes.slice(1, 4),
    style.side > 0 ? lanes.slice(2, 4) : lanes.slice(1, 3),
    style.side > 0 ? lanes.slice(1, 3) : lanes.slice(2, 4),
  ]
  if (lanes.length === 4 && style.side > 0) [options[2], options[3]] = [options[3], options[2]]
  return options.flatMap((cells, index) => {
    if (style.width === lanes.length && cells.length < lanes.length) {
      if (lanes.every(cell => cell !== undefined)) return []
    }
    if (!cells.every((cell): cell is TrailCell => cell !== undefined)) return []
    const cost = Math.abs(cells.length - style.width) * 4 + (lanes.length === 4 ? Number(index === 3) : index * .1)
    return [{ row: { center, cells, rail: style.rail }, cost, score: Infinity }]
  })
}

/** Pick the lowest-cost chain of treads that still has a walkable lane between every pair of rows. */
export function connectedTrail(choices: readonly Candidate[][], side: 0 | 2) {
  for (const [index, row] of choices.entries()) {
    for (const option of row) {
      if (!index) {
        option.score = option.cost
        continue
      }
      for (const previous of choices[index - 1]) {
        const score = previous.score + option.cost
        if (score >= option.score) continue
        const overlap = option.row.cells.filter(cell =>
          previous.row.cells.some(neighbor => cell.at[side] === neighbor.at[side]))
        const summit = index === choices.length - 1
        if (summit ? !overlap.some(cell => cell.at[side] !== option.row.center[side]) : !overlap.length) continue
        option.score = score
        option.previous = previous
      }
    }
    if (row.every(option => !Number.isFinite(option.score))) return
  }
  const final = choices.at(-1)!.reduce((best, option) => option.score < best.score ? option : best)
  const rows: TrailRow[] = []
  for (let choice: Candidate | undefined = final; choice; choice = choice.previous) rows.push(choice.row)
  return rows.reverse()
}
