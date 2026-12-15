import { BudgetCache } from 'slop3.js/render/cache'
import { VoxelPacker, type PackedVoxels } from 'slop3.js/voxel/packing'
import { usedSurfaceVoxels, type ColumnVoxels } from './column-voxels'

interface SurfaceColumn {
  data: Uint16Array<ArrayBuffer>
  oceanFloor?: Int16Array<ArrayBuffer> | null
  sections?: ColumnVoxels['sections']
}
type CachedColumn = SurfaceColumn & PackedVoxels

const CACHE_BYTES = 16 * 1024 * 1024
// Also bound the map and metadata when nearly uniform ocean columns compress to just a few runs.
const CACHE_COLUMNS = 4096
function size({ oceanFloor, sections }: SurfaceColumn, packed: Uint16Array) {
  let bytes = packed.byteLength + (oceanFloor?.byteLength ?? 0)
  for (const voxels of sections?.values() ?? []) bytes += voxels.byteLength
  return bytes
}
const copy = ({ oceanFloor, sections }: SurfaceColumn, data: SurfaceColumn['data']): SurfaceColumn => ({
  data, oceanFloor: oceanFloor?.slice() ?? oceanFloor,
  sections: sections && new Map(Array.from(sections, ([cy, voxels]) => [cy, voxels.slice()])),
})

/** Reuse the generated terrain before any edits, dock blocks or liquids are applied. */
export class GeneratedColumns {
  private readonly entries: BudgetCache<string, CachedColumn>
  private readonly codec = new VoxelPacker()

  constructor(private readonly limit = CACHE_BYTES) {
    this.entries = new BudgetCache(CACHE_COLUMNS, limit)
  }

  remember(key: string, column: SurfaceColumn) {
    const packed = this.codec.pack(column.data, usedSurfaceVoxels(column.data))
    const bytes = size(column, packed.data)
    if (bytes <= this.limit) this.entries.set(key, { ...copy(column, packed.data), ...packed }, bytes)
  }

  get(key: string) {
    const cached = this.entries.get(key)
    if (cached) return copy(cached, this.codec.unpack(cached))
  }
}
