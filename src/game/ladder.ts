import { architectureStates } from '../world/architecture-blocks'
import { boxOverlapsCell } from '../world/construction'
import type { BlockReader, Vec3 } from '../world/grid'

export function ladderContact([x, y, z]: Vec3, read: BlockReader): number | undefined {
  const min: Vec3 = [x - .35, y - .06, z - .35]
  const max: Vec3 = [x + .35, y + .64, z + .35]
  for (let by = Math.floor(min[1]); by <= Math.floor(max[1]); by++) {
    for (let bz = Math.floor(min[2]); bz <= Math.floor(max[2]); bz++) {
      for (let bx = Math.floor(min[0]); bx <= Math.floor(max[0]); bx++) {
        const state = architectureStates.get(read(bx, by, bz))
        if (state?.block.form === 'ladder' && boxOverlapsCell(min, max, [bx, by, bz], state.block.shape(state)![0])) {
          return state.direction
        }
      }
    }
  }
}
