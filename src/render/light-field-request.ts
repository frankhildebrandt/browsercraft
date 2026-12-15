import { columnWindow } from 'slop3.js/voxel/column-window'
import { lightEmissions } from '../blocks/catalog'
import type { LightEmission } from '../blocks/light'
import { columnVoxel, type ColumnVoxels } from '../world/column-voxels'
import { SIZE, UNKNOWN, columnIndex, columnKey, inBounds } from '../world/grid'
import type { BlockReader, Vec3 } from '../world/grid'
import { oceanBlock } from '../world/ocean'
import type { Column } from '../world/world'

/** A light source in the light field: where it sits and how it shines. */
export interface FieldSource { cell: Vec3; light: LightEmission }
/** A light source as it crosses into the worker: its cell and the index of its emission profile. */
export interface LightFieldSource { cell: Vec3; tone: number }

/** One light field build. `columns` are snapshots that changed since the last request; `keep` lists every column still in use. */
export interface LightFieldRequest {
  id: number
  width: number
  height: number
  origin: Vec3
  bounds: [width: number, depth: number]
  sources: LightFieldSource[]
  columns: [string, ColumnVoxels][]
  keep: string[]
  /** Writable RGBA volume. Ownership returns to the renderer with the result. */
  pixels: Uint8Array<ArrayBuffer>
}

export interface LightFieldResult { id: number; pixels: Uint8Array<ArrayBuffer> }

const tones = new Map(lightEmissions.map((light, index) => [light, index]))

/** The renderer and the worker index their color palettes in catalog order. */
export const lightFieldSource = ({ cell, light }: FieldSource): LightFieldSource => ({ cell, tone: tones.get(light)! })

type LightColumn = Pick<Column, keyof ColumnVoxels | 'flow'>

/**
 * Index the live or transferred columns once. Supply a height when all reads stay inside the volume.
 * A volume fully inside the island needs no further world bounds checks.
 */
export function lightFieldReader(columns: ReadonlyMap<string, LightColumn>, [ox, oy, oz]: Vec3, side: number,
  width: number, depth: number, height?: number): BlockReader {
  const read = columnWindow(SIZE, { x: ox, z: oz, width: side },
    (x, z) => columns.get(columnKey(x, z)), (column, x, y, z) => {
      if (!column?.data) return UNKNOWN
      return column.flow?.get(columnIndex(x, y, z)) ?? columnVoxel(column, x, y, z)
    })
  if (height !== undefined && inBounds(ox, oy, oz, width, depth) &&
    inBounds(ox + side - 1, oy + height - 1, oz + side - 1, width, depth)) return read
  return (x, y, z) => inBounds(x, y, z, width, depth) ? read(x, y, z) : oceanBlock(y)
}
