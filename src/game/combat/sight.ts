import { clearSight } from 'slop3.js/voxel/sight'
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
  return clearSight(from, to, MAX_CELLS, (x, y, z) => hides(read(x, y, z)))
}
