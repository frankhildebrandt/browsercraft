import { AREA, SIZE, chunkOf, columnIndex, columnKey, type Vec3 } from '../grid'
import type { IslandPrefab } from './island/island-prefab'
import type { TerrainHeight } from './island/prefab-builder'
import { PrefabColumn } from './prefab-column'
import type { VoxelBrush } from 'slop3.js/voxel/brush'

type Volume = readonly [Vec3, Vec3, number]
interface Column { cx: number; cz: number; low: number; high: number; boxes: Volume[] }

/** Preserve draw order while streaming a large landmark one intersecting column at a time. */
export class PrefabVolumeIndex {
  private readonly columns = new Map<string, Column>()

  constructor(readonly prefab: IslandPrefab) {
    for (const box of prefab.volumes) {
      const [a, b] = box
      const x = chunkOf(Math.min(a[0], b[0])), ex = chunkOf(Math.max(a[0], b[0]))
      const z = chunkOf(Math.min(a[2], b[2])), ez = chunkOf(Math.max(a[2], b[2]))
      const y = Math.min(a[1], b[1]), ey = Math.max(a[1], b[1])
      for (let cz = z; cz <= ez; cz++) for (let cx = x; cx <= ex; cx++) {
        const key = columnKey(cx, cz)
        const column = this.columns.get(key)
        if (column) {
          column.boxes.push(box)
          column.low = Math.min(column.low, y)
          column.high = Math.max(column.high, ey)
        } else this.columns.set(key, { cx, cz, low: y, high: ey, boxes: [box] })
      }
    }
  }

  top(cx: number, cz: number) { return this.columns.get(columnKey(cx, cz))?.high ?? 0 }

  stamp(brush: VoxelBrush, cx: number, cz: number) {
    for (const [a, b, block] of this.columns.get(columnKey(cx, cz))?.boxes ?? []) brush.fill(a, b, block)
  }

  /** Yield final visible construction voxels without holding the whole castle in a second map. */
  *overview(surface: TerrainHeight): IterableIterator<[Vec3, number]> {
    for (const { cx, cz, low, high } of this.columns.values()) {
      const data = new Uint16Array((high + 1) * AREA)
      this.stamp(new PrefabColumn(data, cx, cz), cx, cz)
      for (let z = 0; z < SIZE; z++) for (let x = 0; x < SIZE; x++) {
        const wx = cx * SIZE + x, wz = cz * SIZE + z
        const start = Math.max(low, surface(wx, wz) + 1)
        for (let y = start; y <= high; y++) {
          const id = data[columnIndex(x, y, z)]
          if (id) yield [[wx, y, wz], id]
        }
      }
    }
  }
}
