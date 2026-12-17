import { visitVoxels } from 'slop3.js/voxel/ray'
import { Block } from './block-ids'
import { blocks } from '../blocks/catalog'
import { blockShapes } from './collision-shape'
import { intersectBox } from 'slop3.js/geometry/intersections'
import { UNKNOWN } from './grid'
import type { BlockReader, Vec3 } from './grid'
import { isWater } from './water-level'
import { architectureStates } from './architecture-blocks'

export const REACH = 6
export interface Hit { block: number; cell: Vec3; face: Vec3; adjacent: Vec3; distance: number; height: number }
interface Intersection { distance: number; axis: number; slope?: boolean }

function intersectBlock(id: number, cell: Vec3, origin: Vec3, delta: Vec3, read: BlockReader,
  start: number, end: number, entry: number): Intersection | undefined {
  const state = architectureStates.get(id)
  const slope = state?.block.design.slope
  if (slope) return slope.intersect(state.direction, cell, origin, delta, start, end, entry)
  const shapes = blockShapes(id, cell, read, true)
  if (!shapes) return { distance: start, axis: entry }
  let nearest: Intersection | undefined
  for (const shape of shapes) {
    const hit = intersectBox(origin, delta, cell, shape, start, end)
    if (hit && (!nearest || hit.distance < nearest.distance)) nearest = hit
  }
  return nearest
}

/** Traverse the cells with positive ray length and prefer X, Y, Z at exact ties. */
export function raycast(origin: Vec3, direction: Vec3, read: BlockReader, reach = REACH, targetWater = false): Hit | null {
  return visitVoxels(origin, direction, reach, (cell, delta, distance, end, entry) => {
    const block = read(...cell)
    if (block === UNKNOWN) return null
    let selectedCell = cell, selected = block
    let target = blocks[block]?.target || (targetWater && isWater(block))
      ? intersectBlock(block, cell, origin, delta, read, distance, end, entry) : undefined
    if (blocks[block]?.plantingSurface !== undefined) {
      const above: Vec3 = [cell[0], cell[1] + 1, cell[2]]
      const plant = read(...above)
      if (blocks[plant]?.rootsOnPlanter && blocks[plant].target) {
        const rooted = intersectBlock(plant, above, origin, delta, read, distance, end, entry)
        if (rooted && (!target || rooted.distance < target.distance)) {
          target = rooted
          selected = plant
          selectedCell = above
        }
      }
    }
    if (target) {
      const face: Vec3 = [0, 0, 0]
      if (target.slope) face[1] = 1
      else if (target.axis >= 0) face[target.axis] = -Math.sign(delta[target.axis])
      return { block: isWater(selected) ? Block.Water : selected, cell: selectedCell, face,
        adjacent: selectedCell.map((value, axis) => value + face[axis]) as Vec3, distance: target.distance,
        height: origin[1] + delta[1] * target.distance - selectedCell[1] }
    }
  }) ?? null
}
