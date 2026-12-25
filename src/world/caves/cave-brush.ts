import { type ColumnVoxels, columnVoxel, writeColumnVoxel } from '../column-voxels'
import { AREA, MIN_Y, SIZE } from '../grid'
import { VoxelBrush, type ReplaceRule } from 'slop3.js/voxel/brush'

/** Use the normal voxel representation for rock, so only carved underground sections allocate. */
export class CaveBrush extends VoxelBrush {
  constructor(private readonly column: ColumnVoxels, cx: number, cz: number, deepOnly = false) {
    super([cx * SIZE, MIN_Y + 1, cz * SIZE],
      [(cx + 1) * SIZE - 1, deepOnly ? -1 : column.data.length / AREA - 1, (cz + 1) * SIZE - 1])
  }

  /** Read a voxel inside the brush's own column. */
  read(x: number, y: number, z: number) { return columnVoxel(this.column, x - this.minX, y, z - this.minZ) }

  protected paint(x: number, y: number, z: number, block: number, replace?: ReplaceRule) {
    const lx = x - this.minX, lz = z - this.minZ
    if (!replace || replace(columnVoxel(this.column, lx, y, lz), block)) writeColumnVoxel(this.column, lx, y, lz, block)
  }
}
