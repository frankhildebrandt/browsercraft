import { blocks } from '../blocks/catalog'
import { architectureDirections, architectureStates, connectsFence } from './architecture-blocks'
import { architectureShape, fenceLinks } from './architecture-shapes'
import { blockBox, boxOverlapsCell } from './construction'
import type { Box } from './construction'
import type { BlockReader, Vec3 } from './grid'
import { roofClearance } from './roof-shape'

export const fenceWall = (id: number) => Boolean(blocks[id]?.occludes && blocks[id]?.solid)

export function ladderSupported(id: number, [x, y, z]: Vec3, read: BlockReader) {
  const state = architectureStates.get(id)
  if (state?.block.form !== 'ladder') return true
  const [dx, dz] = architectureDirections[state.direction]
  return fenceWall(read(x + dx, y, z + dz))
}

export function blockShapes(id: number, cell: Vec3, read: BlockReader, detail = false): readonly Box[] | undefined {
  const form = architectureStates.get(id)?.block.form
  if (form) return architectureShape(id, form === 'fence' ? fenceLinks(cell, read, fenceWall) : 0, detail && form !== 'gate')
  const box = blockBox(id)
  return box ? [box] : undefined
}

export function solidOverlapsCell(id: number, cell: Vec3, min: Vec3, max: Vec3, read: BlockReader) {
  const state = architectureStates.get(id)
  if (state?.block.form === 'roof') {
    return boxOverlapsCell(min, max, cell) && min[1] - cell[1] < roofClearance(state.direction, min, max, cell) - 1e-5
  }
  const shapes = blockShapes(id, cell, read)
  return shapes ? shapes.some(shape => boxOverlapsCell(min, max, cell, shape)) : boxOverlapsCell(min, max, cell)
}

/** Check fence rails that would appear in neighboring cells after placement. */
export function fenceExtensionBlocked([x, y, z]: Vec3, id: number, read: BlockReader, occupied: (cell: Vec3, box: Box) => boolean) {
  const wall = fenceWall(id)
  if (!wall && !connectsFence(id, 0) && !connectsFence(id, 1)) return false
  return architectureDirections.some(([dx, dz], direction) => {
    if (!wall && !connectsFence(id, direction)) return false
    const cell: Vec3 = [x + dx, y, z + dz]
    const neighbor = read(...cell)
    if (architectureStates.get(neighbor)?.block.form !== 'fence') return false
    const arm = architectureShape(neighbor, 1 << ((direction + 2) % 4))?.[1]
    return arm !== undefined && occupied(cell, arm)
  })
}
