import { Block, WALL_TORCH_BASE, WOOD_ID_STRIDE } from './block-ids'
import type { Vec3 } from './grid'
import { woodBase } from './wood-species'

/** Keep this order stable because it is encoded into placed block IDs. */
export const torchWalls = [[-1, 0], [1, 0], [0, -1], [0, 1]] as const

export function wallTorchId(id: number, direction: number) {
  return WALL_TORCH_BASE + direction + Math.floor(id / WOOD_ID_STRIDE) * WOOD_ID_STRIDE
}

export function wallTorchDirection(id: number) {
  if (id < WALL_TORCH_BASE) return
  const direction = woodBase(id) - WALL_TORCH_BASE
  if (direction >= 0 && direction < torchWalls.length) return direction
}

export function torchPlacement(id: number, [dx, , dz]: Vec3) {
  if (woodBase(id) !== Block.Torch || (!dx && !dz)) return id
  const direction = torchWalls.findIndex(([x, z]) => x === -dx && z === -dz)
  return direction < 0 ? id : wallTorchId(id, direction)
}

export function torchAnchor([x, y, z]: Vec3, direction: number): Vec3 {
  const [dx, dz] = torchWalls[direction]
  return [x + dx, y, z + dz]
}
