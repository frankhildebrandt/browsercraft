import { Block } from './block-ids'
import { blocks } from '../blocks/catalog'
import { blockShapes } from './collision-shape'
import type { Box } from '../blocks/geometry'
import { UNKNOWN } from './grid'
import type { BlockReader, Vec3 } from './grid'
import { isWater } from './water-level'
import { architectureStates } from './architecture-blocks'

export const REACH = 6
export interface Hit { block: number; cell: Vec3; face: Vec3; adjacent: Vec3; distance: number; height: number }
interface Intersection { distance: number; axis: number; slope?: boolean }

function intersectBox(origin: Vec3, delta: number[], cell: Vec3, [min, max]: Box, entry: number, reach: number) {
  let near = -Infinity, far = reach, axis = -1
  for (let i = 0; i < 3; i++) {
    const start = cell[i] + min[i] - origin[i]
    const end = cell[i] + max[i] - origin[i]
    if (!delta[i]) {
      if (start > 0 || end < 0) return
      continue
    }
    const a = start / delta[i], b = end / delta[i]
    if (Math.min(a, b) > near) {
      near = Math.min(a, b)
      axis = i
    }
    far = Math.min(far, Math.max(a, b))
    if (far < near) return
  }
  return far >= entry ? { distance: Math.max(entry, near), axis: near >= entry - 1e-9 ? axis : -1 } : undefined
}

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
  const length = Math.hypot(...direction)
  if (!length) return null
  const delta = direction.map(value => value / length) as Vec3
  const cell = origin.map(Math.floor) as Vec3
  const sign = delta.map(Math.sign)
  for (let axis = 0; axis < 3; axis++) {
    if (sign[axis] < 0 && origin[axis] === cell[axis]) cell[axis]--
  }
  const step = delta.map(value => Math.abs(1 / value))
  const next = delta.map((value, axis) => value === 0 ? Infinity :
    (cell[axis] + Number(value > 0) - origin[axis]) / value)
  let entry = origin.findIndex((value, axis) => sign[axis] !== 0 && Number.isInteger(value))
  for (let distance = 0; distance <= reach;) {
    const block = read(...cell)
    if (block === UNKNOWN) return null
    const boundary = Math.min(...next)
    const end = Math.min(reach, boundary)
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
      else if (target.axis >= 0) face[target.axis] = -sign[target.axis]
      return { block: isWater(selected) ? Block.Water : selected, cell: selectedCell, face,
        adjacent: selectedCell.map((value, axis) => value + face[axis]) as Vec3, distance: target.distance,
        height: origin[1] + delta[1] * target.distance - selectedCell[1] }
    }
    distance = boundary
    if (!Number.isFinite(distance)) break
    entry = next.findIndex(value => Math.abs(value - distance) < 1e-10)
    for (let axis = 0; axis < 3; axis++) {
      if (Math.abs(next[axis] - distance) >= 1e-10) continue
      cell[axis] += sign[axis]
      next[axis] += step[axis]
    }
  }
  return null
}
