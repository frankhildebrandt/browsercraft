import { usedSurfaceVoxels, type ColumnVoxels } from './column-voxels'

interface SurfaceColumn {
  data: Uint16Array<ArrayBuffer>
  oceanFloor?: Int16Array<ArrayBuffer> | null
  sections?: ColumnVoxels['sections']
}
type CachedColumn = SurfaceColumn & { capacity: number }

const CACHE_BYTES = 16 * 1024 * 1024
const size = ({ data, oceanFloor, sections }: SurfaceColumn) => {
  let bytes = data.byteLength + (oceanFloor?.byteLength ?? 0)
  for (const voxels of sections?.values() ?? []) bytes += voxels.byteLength
  return bytes
}
const copy = ({ oceanFloor, sections }: SurfaceColumn, data: SurfaceColumn['data']): SurfaceColumn => ({
  data, oceanFloor: oceanFloor?.slice() ?? oceanFloor,
  sections: sections && new Map(Array.from(sections, ([cy, voxels]) => [cy, voxels.slice()])),
})

/** Reuse the generated terrain before any edits, dock blocks or liquids are applied. */
export class GeneratedColumns {
  private readonly entries = new Map<string, CachedColumn>()
  private bytes = 0

  constructor(private readonly limit = CACHE_BYTES) {}

  remember(key: string, column: SurfaceColumn) {
    const used = usedSurfaceVoxels(column.data)
    const length = size(column) - (column.data.length - used) * Uint16Array.BYTES_PER_ELEMENT
    if (length > this.limit) return
    this.remove(key)
    while (this.bytes + length > this.limit) this.remove(this.entries.keys().next().value!)
    this.entries.set(key, { ...copy(column, column.data.slice(0, used)), capacity: column.data.length })
    this.bytes += length
  }

  get(key: string) {
    const cached = this.entries.get(key)
    if (!cached) return
    this.entries.delete(key)
    this.entries.set(key, cached)
    const data = new Uint16Array(cached.capacity)
    data.set(cached.data)
    return copy(cached, data)
  }

  private remove(key: string) {
    const cached = this.entries.get(key)
    if (!cached) return
    this.entries.delete(key)
    this.bytes -= size(cached)
  }
}
