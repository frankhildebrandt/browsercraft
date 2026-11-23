import { blocks } from '../blocks/catalog'
import { Block } from './block-ids'
import { AREA, HEIGHT, MIN_Y, SIZE, columnIndex } from './grid'
import { columnVoxel } from './column-voxels'
import type { ColumnVoxels } from './column-voxels'
import { OCEAN_SURFACE } from './ocean'
import { WATER_SURFACE_OFFSET, isWater, waterHeight } from './water-level'

export const WATER_DAYLIGHT_LIMIT = 100

interface SkyFilter { top: number; transmission: number }
export interface SkyColumn { roof: number; water: number; filters?: readonly SkyFilter[] }
export const oceanSkylight: SkyColumn = { roof: MIN_Y + 1, water: OCEAN_SURFACE }
export const unloadedSkylight: SkyColumn = { roof: HEIGHT, water: -Infinity }

export function waterDaylight(depth: number) {
  const remaining = 1 - Math.min(1, Math.max(0, depth / WATER_DAYLIGHT_LIMIT))
  return remaining * remaining
}

export function skyExposure(column: SkyColumn, y: number) {
  if (y < column.roof) return 0
  let exposure = waterDaylight(column.water - y)
  for (const filter of column.filters ?? []) {
    if (y < filter.top) exposure *= filter.transmission
  }
  return exposure
}

/** Trace the column from the sky to the first opaque light blocker. */
export class ColumnSkylight {
  private readonly heights: number[]
  private readonly data: Uint16Array
  private readonly column?: ColumnVoxels

  constructor(source: Uint16Array | ColumnVoxels, private readonly flow?: ReadonlyMap<number, number>) {
    this.column = source instanceof Uint16Array ? undefined : source
    this.data = source instanceof Uint16Array ? source : source.data
    this.heights = [...this.column?.sections.keys() ?? []].sort((a, b) => b - a)
  }

  at(x: number, z: number): SkyColumn {
    let water = -Infinity
    let filters: SkyFilter[] | undefined
    const read = (y: number) => {
      const index = columnIndex(x, y, z)
      return this.flow?.get(index) ?? this.data[index] ?? (this.column ? columnVoxel(this.column, x, y, z) : Block.Air)
    }
    const visit = (start: number, end: number) => {
      for (let y = start; y >= end; y--) {
        const id = read(y)
        const block = blocks[id]
        if (block?.occludes) {
          if (!block.skyTransmission) return y + 1
          filters ??= []
          filters.push({ top: y + 1, transmission: block.skyTransmission })
        }
        if (water === -Infinity && isWater(id)) water = y + waterHeight(id)
      }
    }
    const denseTop = this.data.length / AREA - 1
    for (const section of this.heights) {
      if (section < 0) break
      const roof = visit(Math.min(HEIGHT - 1, (section + 1) * SIZE - 1), Math.max(denseTop + 1, section * SIZE))
      if (roof !== undefined) return { roof, water, filters }
    }
    const roof = visit(denseTop, 0)
    if (roof !== undefined) return { roof, water, filters }

    const floor = this.column?.oceanFloor?.[x + z * SIZE] ?? 0
    if (this.heights.some(section => section < 0)) {
      const deepRoof = visit(-1, MIN_Y)
      if (deepRoof !== undefined) return { roof: deepRoof, water, filters }
    }
    if (water === -Infinity && floor < -1) water = -1 + WATER_SURFACE_OFFSET
    return { roof: floor < 0 ? floor + 1 : 0, water, filters }
  }
}
