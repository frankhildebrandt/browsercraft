import { chunkOf } from '../grid'
import { IslandPrefab } from './island/island-prefab'
import type { VoxelBrush } from 'slop3.js/voxel/brush'
import { PrefabVolumeIndex } from './volume-index'

export class IndexedIslandPrefab extends IslandPrefab {
  private readonly index: PrefabVolumeIndex = new PrefabVolumeIndex(this)

  override columnTop(cx: number, cz: number) { return this.index.top(cx, cz) }
  override overview() { return this.index.overview(this.surface) }

  override stamp(brush: VoxelBrush) {
    const cx = chunkOf(brush.minX), cz = chunkOf(brush.minZ)
    if (cx === chunkOf(brush.maxX) && cz === chunkOf(brush.maxZ)) this.index.stamp(brush, cx, cz)
    else super.stamp(brush)
  }
}
