import { blocks } from '../../blocks/catalog'
import type { BlockReader, Vec3 } from '../../world/grid'

/** Whether a block hides what lies behind it: solid blocks do, the canopy of a tree does not. */
const hides = (id: number) => {
  const block = blocks[id]
  return block !== undefined && block.solid && block.tree !== 'canopy'
}

/** Longest line that is checked, in cells. */
const MAX_CELLS = 256

/**
 * Whether nothing solid lies on the straight line between `from` and `to`. The cells along the line are visited one
 * by one, so no thin wall is skipped. Plants, water, tree canopies and columns that are not loaded leave the view
 * open, and so do the two cells the line starts and ends in: a fighter may stand on a slab or in a doorway.
 */
export function sightClear(read: BlockReader, from: Vec3, to: Vec3): boolean {
  const delta = [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
  const cell = [Math.floor(from[0]), Math.floor(from[1]), Math.floor(from[2])]
  const last = [Math.floor(to[0]), Math.floor(to[1]), Math.floor(to[2])]
  const step = delta.map(Math.sign)
  // Share of the line (0 at `from`, 1 at `to`) at which it crosses into the next cell along each axis.
  const next = delta.map((value, axis) => value === 0 ? Infinity : (cell[axis] + (value > 0 ? 1 : 0) - from[axis]) / value)
  const span = delta.map(value => value === 0 ? Infinity : Math.abs(1 / value))
  for (let visited = 0; visited < MAX_CELLS; visited++) {
    const axis = next[0] <= next[1] && next[0] <= next[2] ? 0 : next[1] <= next[2] ? 1 : 2
    if (next[axis] > 1) return true
    cell[axis] += step[axis]
    next[axis] += span[axis]
    if (cell[0] === last[0] && cell[1] === last[1] && cell[2] === last[2]) return true
    if (hides(read(cell[0], cell[1], cell[2]))) return false
  }
  return true
}
