import { usedSurfaceVoxels, type ColumnVoxels } from './column-voxels'

interface SurfaceColumn {
  data: Uint16Array<ArrayBuffer>
  oceanFloor?: Int16Array<ArrayBuffer> | null
  sections?: ColumnVoxels['sections']
}
type CachedColumn = SurfaceColumn & { capacity: number; packed: boolean }

const CACHE_BYTES = 16 * 1024 * 1024
// Also bound the map and metadata when nearly uniform ocean columns compress to just a few runs.
const CACHE_COLUMNS = 4096
const size = ({ data, oceanFloor, sections }: SurfaceColumn, dataBytes = data.byteLength) => {
  let bytes = dataBytes + (oceanFloor?.byteLength ?? 0)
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
  private readonly scratch = new Uint16Array(32 * 1024)
  private bytes = 0

  constructor(private readonly limit = CACHE_BYTES) {}

  /** Retain runs of solid rock and water only if they beat a plain copy. */
  private pack(data: Uint16Array, used: number) {
    const limit = Math.min(this.scratch.length, used - 1)
    let size = 0
    for (let i = 0; i < used;) {
      if (size + 2 > limit) return
      const start = i, block = data[i++]
      const end = Math.min(used, start + 0xffff)
      while (i < end && data[i] === block) i++
      this.scratch[size++] = block
      this.scratch[size++] = i - start
    }
    return this.scratch.slice(0, size)
  }

  remember(key: string, column: SurfaceColumn) {
    const used = usedSurfaceVoxels(column.data)
    const packed = this.pack(column.data, used)
    const length = size(column, packed?.byteLength ?? used * Uint16Array.BYTES_PER_ELEMENT)
    if (length > this.limit) return
    this.remove(key)
    while (this.entries.size >= CACHE_COLUMNS || this.bytes + length > this.limit) this.remove(this.entries.keys().next().value!)
    const entry = copy(column, packed ?? column.data.slice(0, used))
    this.entries.set(key, { ...entry, capacity: column.data.length, packed: !!packed })
    this.bytes += length
  }

  get(key: string) {
    const cached = this.entries.get(key)
    if (!cached) return
    this.entries.delete(key)
    this.entries.set(key, cached)
    const data = new Uint16Array(cached.capacity)
    if (cached.packed) {
      for (let i = 0, offset = 0; i < cached.data.length; i += 2) {
        const end = offset + cached.data[i + 1]
        const block = cached.data[i]
        while (offset < end) data[offset++] = block
      }
    } else data.set(cached.data)
    return copy(cached, data)
  }

  private remove(key: string) {
    const cached = this.entries.get(key)
    if (!cached) return
    this.entries.delete(key)
    this.bytes -= size(cached)
  }
}
