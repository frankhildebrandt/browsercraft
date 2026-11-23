import { blocks } from '../blocks/catalog'
import { columnVoxel } from './column-voxels'
import { AREA, MIN_Y, SIZE, columnIndex } from './grid'
import { isLava } from './lava-level'
import { isWater } from './water-level'
import type { Column } from './world'

const unknown = -32768
const blocksPrecipitation = (id: number) => blocks[id]?.solid || isLava(id) || isWater(id)

function scan(column: Column, data: Uint16Array<ArrayBuffer>, x: number, z: number, index: number) {
  let highest = MIN_Y + 1
  for (const [cy, section] of column.sections) {
    const base = cy * SIZE
    for (let row = SIZE - 1; row >= 0 && base + row + 1 > highest; row--) {
      if (!blocksPrecipitation(section[index + row * AREA])) continue
      highest = base + row + 1
      break
    }
  }
  for (let y = data.length / AREA - 1; y >= 0 && y + 1 > highest; y--) {
    if (blocksPrecipitation(data[index + y * AREA])) return y + 1
  }
  for (let y = -1; y >= highest; y--) {
    if (blocksPrecipitation(columnVoxel(column, x, y, z))) return y + 1
  }
  return highest
}

/** Resolve each roof height once per loaded column revision. */
export class PrecipitationSurface {
  private readonly cached = new WeakMap<Column, { revision: number; heights: Int16Array }>()

  ceiling(column: Column, data: Uint16Array<ArrayBuffer>, x: number, z: number) {
    let entry = this.cached.get(column)
    if (!entry) {
      entry = { revision: -1, heights: new Int16Array(AREA) }
      this.cached.set(column, entry)
    }
    if (entry.revision !== column.revision) {
      entry.revision = column.revision
      entry.heights.fill(unknown)
    }
    const index = columnIndex(x, 0, z)
    if (entry.heights[index] === unknown) entry.heights[index] = scan(column, data, x, z, index)
    return entry.heights[index]
  }
}
