import { blocks } from '../../blocks/catalog'
import { Block } from '../block-ids'
import type { Vec3 } from '../grid'
import { IndexedIslandPrefab } from './indexed-island-prefab'

const UNTOUCHED = 0xffff

/**
 * A landmark with many rooms whose distant view needs only its outside. The overview keeps what a straight
 * look from above or from any side meets first, and leaves out the sea and everything behind the walls.
 */
export class ExteriorIslandPrefab extends IndexedIslandPrefab {
  override *overview(): IterableIterator<[Vec3, number]> {
    const { minX, minY, minZ } = this
    const size: Vec3 = [this.maxX - minX + 1, this.topY - minY + 1, this.maxZ - minZ + 1]
    const strides: Vec3 = [1, size[0] * size[2], size[0]]
    const cells = new Uint16Array(size[0] * size[1] * size[2]).fill(UNTOUCHED)
    for (const [a, b, block] of this.volumes) {
      for (let y = Math.min(a[1], b[1]); y <= Math.max(a[1], b[1]); y++) for (let z = Math.min(a[2], b[2]); z <= Math.max(a[2], b[2]); z++) {
        const row = (y - minY) * strides[1] + (z - minZ) * strides[2] - minX
        cells.fill(block, row + Math.min(a[0], b[0]), row + Math.max(a[0], b[0]) + 1)
      }
    }
    const seen = new Uint8Array(cells.length)
    const open = (block: number) => block === UNTOUCHED || block === Block.Air
    const look = (axis: number, forward: boolean) => {
      const u = (axis + 1) % 3, v = (axis + 2) % 3
      const step = forward ? strides[axis] : -strides[axis]
      for (let a = 0; a < size[u]; a++) for (let b = 0; b < size[v]; b++) {
        let address = a * strides[u] + b * strides[v] + (forward ? 0 : (size[axis] - 1) * strides[axis])
        for (let i = 0; i < size[axis]; i++, address += step) {
          const block = cells[address]
          if (open(block)) continue
          if (block === Block.Water) break
          seen[address] = 1
          if (blocks[block]?.occludes) break
        }
      }
    }
    look(1, false)
    for (const axis of [0, 2]) for (const forward of [true, false]) look(axis, forward)
    for (let y = 0; y < size[1]; y++) for (let z = 0; z < size[2]; z++) for (let x = 0; x < size[0]; x++) {
      const address = x + z * strides[2] + y * strides[1]
      if (seen[address] && minY + y > this.surface(minX + x, minZ + z)) yield [[minX + x, minY + y, minZ + z], cells[address]]
    }
  }
}
