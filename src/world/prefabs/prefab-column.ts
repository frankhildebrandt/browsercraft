import { AREA, SIZE, columnIndex } from '../grid'
import { VoxelBrush } from 'slop3.js/voxel/brush'
import type { ReplaceRule } from 'slop3.js/voxel/brush'
export type { VoxelPrefab } from 'slop3.js/voxel/brush'

/** Write a world-space prefab into a single generated column, including over chunk seams. */
export class PrefabColumn extends VoxelBrush {
  readonly height: number

  constructor(private readonly data: Uint16Array, cx: number, cz: number) {
    super([cx * SIZE, 0, cz * SIZE], [(cx + 1) * SIZE - 1, data.length / AREA - 1, (cz + 1) * SIZE - 1])
    this.height = data.length / AREA
  }

  protected paint(x: number, y: number, z: number, block: number, replace?: ReplaceRule) {
    const index = columnIndex(x - this.minX, y, z - this.minZ)
    if (!replace || replace(this.data[index], block)) this.data[index] = block
  }

  protected override paintRow(x0: number, x1: number, y: number, z: number, block: number, replace?: ReplaceRule) {
    if (replace) return super.paintRow(x0, x1, y, z, block, replace)
    const start = columnIndex(x0 - this.minX, y, z - this.minZ)
    this.data.fill(block, start, start + x1 - x0 + 1)
  }
}
