import { Block } from '../block-ids'
import { AREA, HEIGHT, SIZE, type Vec3 } from '../grid'
import { VoxelBrush } from '../prefabs/voxel-brush'

/** Resolve overlapping station, approach and tower blocks for one distant terrain chunk. */
export class CablewayOverview extends VoxelBrush {
  private readonly blocks = new Map<number, number>()
  private readonly terrain = new Map<number, number>()
  constructor(cx: number, cz: number, private readonly ground: (x: number, z: number) => number) {
    super([cx * SIZE, 0, cz * SIZE], [(cx + 1) * SIZE - 1, HEIGHT - 1, (cz + 1) * SIZE - 1])
  }

  protected paint(x: number, y: number, z: number, block: number) {
    const cell = x - this.minX + (z - this.minZ) * SIZE, key = cell + y * AREA
    if (block === Block.Air) { this.blocks.delete(key); return }
    let floor = this.terrain.get(cell)
    if (floor === undefined) this.terrain.set(cell, floor = this.ground(x, z))
    if (y >= floor) this.blocks.set(key, block)
  }

  *entries(): IterableIterator<[Vec3, number]> {
    for (const [key, block] of this.blocks) {
      yield [[this.minX + key % SIZE, Math.floor(key / AREA), this.minZ + Math.floor(key % AREA / SIZE)], block]
    }
  }
}
