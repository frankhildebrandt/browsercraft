import type { TrailCell } from './graded-trail'

const tread = (cell: TrailCell) => cell.at[1] + (cell.stair === undefined ? 1 : 2)

/** Place the roof four blocks above the highest tread a moving body can overlap. */
export function trailTunnelRoof(cell: TrailCell, cellAt: (x: number, z: number) => TrailCell | undefined) {
  const [x, y, z] = cell.at
  let floor = tread(cell)
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const next = cellAt(x + dx, z + dz)
    if (next && Math.abs(next.at[1] - y) <= 1) floor = Math.max(floor, tread(next))
  }
  return floor + 4
}
