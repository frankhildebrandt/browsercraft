import { Block } from './block-ids'
import { blocks } from '../blocks/catalog'
import { blockShapes } from './collision-shape'
import type { Box } from './construction'
import { UNKNOWN } from './grid'
import type { BlockReader, Vec3 } from './grid'
import { isWater } from './water-level'
import { architectureStates } from './architecture-blocks'
import { intersectRoof } from './roof-shape'

export const REACH = 6
export interface Hit { block: number; cell: Vec3; face: Vec3; adjacent: Vec3; distance: number; height: number }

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
    if (blocks[block]?.target || (targetWater && isWater(block))) {
      const state = architectureStates.get(block)
      const roof = state?.block.form === 'roof'
      const shapes = roof ? undefined : blockShapes(block, cell, read, true)
      let target: { distance: number; axis: number; slope?: boolean } | undefined = roof
        ? intersectRoof(state.direction, cell, origin, delta, distance, Math.min(reach, ...next), entry)
        : shapes ? undefined : { distance, axis: entry }
      for (const shape of shapes ?? []) {
        const hit = intersectBox(origin, delta, cell, shape, distance, reach)
        if (hit && (!target || hit.distance < target.distance)) target = hit
      }
      if (target) {
        const face: Vec3 = [0, 0, 0]
        if (target.slope) face[1] = 1
        else if (target.axis >= 0) face[target.axis] = -sign[target.axis]
        return { block: isWater(block) ? Block.Water : block, cell, face,
          adjacent: cell.map((value, axis) => value + face[axis]) as Vec3, distance: target.distance,
          height: origin[1] + delta[1] * target.distance - cell[1] }
      }
    }
    distance = Math.min(...next)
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
