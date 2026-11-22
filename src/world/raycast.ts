import { Block, blocks } from './blocks'
import { UNKNOWN } from './grid'
import type { BlockReader, Vec3 } from './grid'
import { isWater } from './water-level'

export const REACH = 6
export interface Hit { block: number; cell: Vec3; face: Vec3; adjacent: Vec3; distance: number }

/** Traverse the cells with positive ray length and prefer X, Y, Z at exact ties. */
export function raycast(origin: Vec3, direction: Vec3, read: BlockReader, reach = REACH, targetWater = false): Hit | null {
  const length = Math.hypot(...direction)
  if (!length) return null
  const delta = direction.map(value => value / length)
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
      const face: Vec3 = [0, 0, 0]
      if (entry >= 0) face[entry] = -sign[entry]
      return { block: isWater(block) ? Block.Water : block, cell, face,
        adjacent: cell.map((value, axis) => value + face[axis]) as Vec3, distance }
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
