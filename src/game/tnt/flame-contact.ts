import type { BlockChange } from '../../world/block-change'
import { Block } from '../../world/block-ids'
import type { Vec3 } from '../../world/grid'
import { isLava } from '../../world/lava-level'
import type { World } from '../../world/world'
import type { Fires } from '../fire'

const NEIGHBORS: readonly Vec3[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]

/** The six cells sharing a face with `cell`. */
export const neighborsOf = ([x, y, z]: Vec3): Vec3[] => NEIGHBORS.map(([dx, dy, dz]) => [x + dx, y + dy, z + dz])

/** Whether a flame touches `cell`: lava or an active fire in one of its six neighbours. */
export function touchesFlame(cell: Vec3, world: World, fire: Fires): boolean {
  return neighborsOf(cell).some(next => isLava(world.voxelAt(...next)) || fire.has(next))
}

/** Cells a block change may have brought into contact with a flame: a placed or falling charge, or cells beside new lava. */
export function flameSuspects({ cell, block }: BlockChange): Vec3[] {
  if (block === Block.Tnt) return [cell]
  return isLava(block) ? neighborsOf(cell) : []
}
