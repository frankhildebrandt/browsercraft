import { Block } from './block-ids'
import { cellCoordinates } from './grid'
import type { Vec3 } from './grid'
import type { BlockWrite } from './block-change'
import { hashAt, seedHash } from './noise'
import { VoxelBrush } from './prefabs/voxel-brush'
import type { ReplaceRule } from './prefabs/voxel-brush'
import { TreePrefab } from './prefabs/tree'
import { canPlantTreeOn, GROWTH_STAGES, saplings } from './tree-seeds'
import type { TreeSeed } from './tree-seeds'
import type { World } from './world'

const STAGE_SECONDS = 12

class TreePlan extends VoxelBrush {
  readonly blocks = new Map<string, BlockWrite>()

  constructor([x, y, z]: Vec3) { super([x - 12, y, z - 12], [x + 12, y + 32, z + 12]) }

  protected paint(x: number, y: number, z: number, block: number, replace?: ReplaceRule) {
    const index = `${x},${y},${z}`
    if (!replace || replace(this.blocks.get(index)?.block ?? Block.Air, block)) this.blocks.set(index, { cell: [x, y, z], block })
  }
}

/** Persist growth as ordinary block states and reuse the terrain tree prefab at maturity. */
export class TreeGrowth {
  private readonly due = new Map<number, number>()
  private readonly seed: number
  private time = 0
  private checkAt = 0

  constructor(private readonly world: World) { this.seed = seedHash(world.seed + ':planted-trees') }

  track(index: number, block: number) {
    if (saplings.has(block)) this.due.set(index, this.time + STAGE_SECONDS)
    else this.due.delete(index)
  }

  advance(dt: number, occupied: (cell: Vec3) => boolean) {
    this.time += dt
    if (!this.due.size || this.time + 1e-8 < this.checkAt) return false
    this.checkAt = this.time + .25
    let changed = false
    for (const [index, due] of this.due) {
      if (due > this.time + 1e-8) continue
      const cell = cellCoordinates(index)
      const [x, y, z] = cell
      const block = this.world.baseAt(...cell)
      const sapling = saplings.get(block)
      if (!sapling) {
        this.due.delete(index)
        continue
      }
      this.due.set(index, this.time + 1)
      if (!canPlantTreeOn(this.world.read(x, y - 1, z))) continue
      const grown = sapling.stage + 1 < GROWTH_STAGES ? this.world.growSapling(cell, block, [{ cell, block: block + 1 }])
        : this.grow(cell, block, sapling.seed, occupied)
      changed ||= grown
    }
    return changed
  }

  private grow(cell: Vec3, sapling: number, { kind, log, leaves }: TreeSeed, occupied: (cell: Vec3) => boolean) {
    const [x, y, z] = cell
    const style = hashAt(x, y, z, this.seed)
    const height = (log === Block.RedwoodLog ? 11 : 4) + Math.floor(style * 4)
    const plan = new TreePlan(cell)
    plan.place(new TreePrefab({ x, y: y - 1, z, height, kind, style, leaves, log, snow: false }, this.seed))
    return this.world.growSapling(cell, sapling, plan.blocks.values(), occupied)
  }
}
