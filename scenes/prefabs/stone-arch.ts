import { Block } from '../../src/world/block-ids'
import type { Vec3 } from '../../src/world/grid'
import type { VoxelBrush, VoxelPrefab } from '../../src/world/prefabs/voxel-brush'

/** A stepped barrel arch, anchored at the middle of its walkable opening. */
export class StoneArch implements VoxelPrefab {
  constructor(private readonly foot: Vec3, private readonly span: number, private readonly stone: number) {}

  stamp(brush: VoxelBrush) {
    const [x, y, z] = this.foot
    const left = x - Math.floor(this.span / 2)
    const right = left + this.span - 1
    for (const pillar of [left - 2, right + 1]) {
      brush.fill([pillar, y, z - 1], [pillar + 1, y + 4, z + 1], this.stone)
      brush.fill([pillar, y, z - 2], [pillar + 1, y, z + 2], Block.CutStone)
      brush.fill([pillar, y + 4, z - 2], [pillar + 1, y + 4, z + 2], Block.CutStone)
      brush.write(pillar, y + 5, z + 2, Block.CopperLantern)
    }
    const radius = this.span / 2
    for (let i = 0; i < this.span; i++) {
      const dx = (i + .5 - radius) / radius
      const archY = y + 3 + Math.round(radius * .75 * Math.sqrt(1 - dx * dx))
      brush.fill([left + i, archY, z - 1], [left + i, archY + 1, z + 1], this.stone)
    }
  }
}
