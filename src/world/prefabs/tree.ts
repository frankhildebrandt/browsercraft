import { blocks } from '../../blocks/catalog'
import { Block } from '../block-ids'
import { hashAt } from '../noise'
import { crownLayers, trunkHeight } from '../tree-crowns'
import type { TreeAnchor } from '../tree-crowns'
import type { PrefabColumn, VoxelPrefab } from './prefab-column'

export class TreePrefab implements VoxelPrefab {
  constructor(private readonly tree: TreeAnchor, private readonly seed: number) {}

  stamp(column: PrefabColumn) {
    const { x, y, z, kind, style, leaves, log, snow } = this.tree
    const height = trunkHeight(kind, this.tree.height)
    const replace = (current: number, incoming: number) =>
      current === Block.Air || (incoming === log && blocks[current]?.render === 'foliage')
    for (let rise = 1; rise <= height; rise++) column.write(x, y + rise, z, log, replace)
    for (const [level, radius, fringe] of crownLayers(kind, style)) {
      for (let dz = -radius; dz <= radius; dz++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const distance = Math.abs(dx) + Math.abs(dz)
          const detail = hashAt(x + dx, y + level, z + dz, this.seed)
          if (distance > radius * 1.65 && detail < .85) continue
          if (kind === 'palm' && dx && dz && Math.abs(dx) !== Math.abs(dz)) continue
          if (fringe && (distance < radius || detail < (level === -3 ? .46 : .23))) continue
          column.write(x + dx, y + height + level, z + dz, leaves, replace)
        }
      }
    }
    if (snow) column.write(x, y + height + 3, z, Block.Snow, replace)
  }
}
