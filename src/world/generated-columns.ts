import type { ColumnVoxels } from './column-voxels'

interface SurfaceColumn {
  data: Uint16Array<ArrayBuffer>
  oceanFloor?: Int16Array<ArrayBuffer> | null
  sections?: ColumnVoxels['sections']
}

const CACHE_BYTES = 16 * 1024 * 1024
const size = ({ data, oceanFloor, sections }: SurfaceColumn) => {
  let bytes = data.byteLength + (oceanFloor?.byteLength ?? 0)
  for (const voxels of sections?.values() ?? []) bytes += voxels.byteLength
  return bytes
}
const copy = ({ data, oceanFloor, sections }: SurfaceColumn): SurfaceColumn => ({
  data: data.slice(), oceanFloor: oceanFloor?.slice() ?? oceanFloor,
  sections: sections && new Map(Array.from(sections, ([cy, voxels]) => [cy, voxels.slice()])),
})

/** Reuse the generated terrain before any edits, dock blocks or liquids are applied. */
export class GeneratedColumns {
  private readonly entries = new Map<string, SurfaceColumn>()
  private bytes = 0

  constructor(private readonly limit = CACHE_BYTES) {}

  remember(key: string, column: SurfaceColumn) {
    const length = size(column)
    if (length > this.limit) return
    this.remove(key)
    while (this.bytes + length > this.limit) this.remove(this.entries.keys().next().value!)
    this.entries.set(key, copy(column))
    this.bytes += length
  }

  get(key: string) {
    const cached = this.entries.get(key)
    if (!cached) return
    this.entries.delete(key)
    this.entries.set(key, cached)
    return copy(cached)
  }

  private remove(key: string) {
    const cached = this.entries.get(key)
    if (!cached) return
    this.entries.delete(key)
    this.bytes -= size(cached)
  }
}
