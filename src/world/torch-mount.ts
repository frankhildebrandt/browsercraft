import { blocks } from '../blocks/catalog'
import { Block } from './block-ids'
import type { BlockReader, Vec3 } from './grid'
import { torchAnchor, torchWalls, wallTorchDirection } from './torch-state'
import { woodBase } from './wood-species'

export const torchWall = (id: number) => Boolean(blocks[id]?.solid && blocks[id]?.occludes)

/** Recover the wall of a legacy torch when it has no floor under it. */
export function torchMount(id: number, cell: Vec3, read?: BlockReader) {
  const direction = wallTorchDirection(id)
  if (direction !== undefined || !read || woodBase(id) !== Block.Torch) return direction
  if (blocks[read(cell[0], cell[1] - 1, cell[2])]?.solid) return
  const wall = torchWalls.findIndex((_, side) => torchWall(read(...torchAnchor(cell, side))))
  return wall < 0 ? undefined : wall
}
