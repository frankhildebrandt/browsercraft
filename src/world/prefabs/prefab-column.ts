import { AREA, SIZE, columnIndex } from '../grid'

export interface VoxelPrefab { stamp(column: PrefabColumn): void }
type ReplaceRule = (existing: number, incoming: number) => boolean

/** Write a world-space prefab into a single generated column, including over chunk seams. */
export class PrefabColumn {
  readonly minX: number
  readonly minZ: number
  readonly maxX: number
  readonly maxZ: number
  readonly height: number

  constructor(private readonly data: Uint16Array, cx: number, cz: number) {
    this.minX = cx * SIZE
    this.minZ = cz * SIZE
    this.maxX = this.minX + SIZE - 1
    this.maxZ = this.minZ + SIZE - 1
    this.height = data.length / AREA
  }

  place(prefab: VoxelPrefab) { prefab.stamp(this) }

  write(x: number, y: number, z: number, block: number, replace?: ReplaceRule) {
    if (x < this.minX || x > this.maxX || z < this.minZ || z > this.maxZ || y < 0 || y >= this.height) return
    const index = columnIndex(x - this.minX, y, z - this.minZ)
    if (!replace || replace(this.data[index], block)) this.data[index] = block
  }
}
