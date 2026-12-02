import type { TrailCell } from './graded-trail'

function tread(cell: TrailCell, climbing: boolean) {
  const floor = cell.at[1] + (cell.stair === undefined ? 1 : 2)
  return climbing && cell.ladder ? Math.max(floor, cell.ladder.top + 1) : floor
}

/** Place the roof four blocks above the highest tread a moving body can overlap. */
export function trailTunnelRoof(cell: TrailCell, cellAt: (x: number, z: number) => TrailCell | undefined, climbing = false) {
  const [x, y, z] = cell.at
  let floor = tread(cell, climbing)
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const next = cellAt(x + dx, z + dz)
    if (next && Math.abs(next.at[1] - y) <= 1) floor = Math.max(floor, tread(next, climbing))
  }
  return floor + 4
}
