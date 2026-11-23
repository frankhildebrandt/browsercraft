import { Block } from './block-ids'
import { doorId, doorStates } from './construction'
import type { BlockReader, Vec3 } from './grid'
import type { World } from './world'

export const aboveDoor = ([x, y, z]: Vec3): Vec3 => [x, y + 1, z]

export function doorAt(cell: Vec3, read: BlockReader) {
  const state = doorStates[read(...cell)]
  if (!state) return
  const [x, y, z] = cell
  const other: Vec3 = [x, y + (state.upper ? -1 : 1), z]
  const paired = read(...other) === doorId(state.kind, state.facing, state.open, !state.upper)
  return { state, other, paired }
}

export function removeDoor(world: World, cell: Vec3) {
  const door = doorAt(cell, world.read)
  if (!world.set(...cell, Block.Air)) return false
  if (door?.paired) world.set(...door.other, Block.Air)
  return true
}
