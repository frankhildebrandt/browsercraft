import { blocks } from '../blocks/catalog'
import { architectureDirections, architectureShape, architectureStates, connectsFence, fenceLinks } from './architecture-blocks'
import { boxOverlapsCell } from './construction'
import type { Box } from '../blocks/geometry'
import type { BlockReader, Vec3 } from './grid'
import { isLava, lavaCorner } from './lava-level'
import { planterOffset, pottedPlantShapes } from './potted-plants'
import { torchMount } from './torch-mount'

export const fenceWall = (id: number) => Boolean(blocks[id]?.occludes && blocks[id]?.solid)

export function ladderSupported(id: number, [x, y, z]: Vec3, read: BlockReader) {
  const state = architectureStates.get(id)
  if (state?.block.form !== 'ladder') return true
  const [dx, dz] = architectureDirections[state.direction]
  return fenceWall(read(x + dx, y, z + dz))
}

export function blockShapes(id: number, cell: Vec3, read: BlockReader, detail = false): readonly Box[] | undefined {
  if (isLava(id)) {
    const [x, y, z] = cell
    const top = Math.max(lavaCorner(read, x, y, z), lavaCorner(read, x + 1, y, z),
      lavaCorner(read, x, y, z + 1), lavaCorner(read, x + 1, y, z + 1))
    return [[[0, 0, 0], [1, top, 1]]]
  }
  const block = blocks[id]
  const offset = planterOffset(id, ...cell, read)
  if (offset) return pottedPlantShapes(id, offset)
  if (block?.mountedModel) return block.mountedModel(torchMount(id, cell, read)).bounds
  const state = architectureStates.get(id)
  if (state) {
    const { form } = state.block
    return state.block.shape(state, form === 'fence' ? fenceLinks(cell, read, fenceWall) : 0, detail && form !== 'gate')
  }
  const parts = block?.parts
  if (parts) return parts
  const box = block?.box
  return box ? [box] : undefined
}

export function solidOverlapsCell(id: number, cell: Vec3, min: Vec3, max: Vec3, read: BlockReader) {
  const state = architectureStates.get(id)
  const slope = state?.block.design.slope
  if (slope) {
    return boxOverlapsCell(min, max, cell) && min[1] - cell[1] < slope.clearance(state.direction, min, max, cell) - 1e-5
  }
  const shapes = blockShapes(id, cell, read)
  if (shapes ? shapes.some(shape => boxOverlapsCell(min, max, cell, shape)) : boxOverlapsCell(min, max, cell)) return true
  if (blocks[id]?.plantingSurface === undefined) return false
  const above: Vec3 = [cell[0], cell[1] + 1, cell[2]]
  const plant = read(...above)
  const offset = planterOffset(plant, ...above, read)
  return Boolean(offset && blocks[plant].solid && pottedPlantShapes(plant, offset).some(shape => boxOverlapsCell(min, max, above, shape)))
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
