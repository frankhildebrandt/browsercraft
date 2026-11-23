import type { Vec3 } from '../grid'

export type ReplaceRule = (existing: number, incoming: number) => boolean
export interface VoxelPrefab { stamp(brush: VoxelBrush): void }

/** World-space drawing operations shared by terrain generation and editable scenes. */
export abstract class VoxelBrush {
  constructor(private readonly min: Vec3, private readonly max: Vec3) {}

  get minX() { return this.min[0] }
  get maxX() { return this.max[0] }
  get minZ() { return this.min[2] }
  get maxZ() { return this.max[2] }

  place(prefab: VoxelPrefab) { prefab.stamp(this) }

  write(x: number, y: number, z: number, block: number, replace?: ReplaceRule) {
    if (x < this.minX || x > this.maxX || y < this.min[1] || y > this.max[1] || z < this.minZ || z > this.maxZ) return
    if (!Number.isInteger(x) || !Number.isInteger(y) || !Number.isInteger(z)) throw new Error('Blockkoordinaten müssen ganzzahlig sein.')
    this.paint(x, y, z, block, replace)
  }

  /** Fill both corner cells and clip the box before visiting its rows. */
  fill(a: Vec3, b: Vec3, block: number, replace?: ReplaceRule) {
    if (!a.every(Number.isSafeInteger) || !b.every(Number.isSafeInteger)) throw new Error('Blockkoordinaten müssen ganzzahlig sein.')
    const x0 = Math.max(this.minX, Math.min(a[0], b[0])), x1 = Math.min(this.maxX, Math.max(a[0], b[0]))
    const y0 = Math.max(this.min[1], Math.min(a[1], b[1])), y1 = Math.min(this.max[1], Math.max(a[1], b[1]))
    const z0 = Math.max(this.minZ, Math.min(a[2], b[2])), z1 = Math.min(this.maxZ, Math.max(a[2], b[2]))
    if (x0 > x1 || y0 > y1 || z0 > z1) return
    for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
      this.paintRow(x0, x1, y, z, block, replace)
    }
  }

  protected paintRow(x0: number, x1: number, y: number, z: number, block: number, replace?: ReplaceRule) {
    for (let x = x0; x <= x1; x++) this.paint(x, y, z, block, replace)
  }

  protected abstract paint(x: number, y: number, z: number, block: number, replace?: ReplaceRule): void
}
