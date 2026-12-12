import { lightEmissions } from '../blocks/catalog'
import type { LightEmission } from '../blocks/light'
import { columnVoxel, type ColumnVoxels } from '../world/column-voxels'
import { UNKNOWN, chunkOf, columnKey, inBounds, localOf } from '../world/grid'
import type { BlockReader, Vec3 } from '../world/grid'
import { oceanBlock } from '../world/ocean'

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

/** Light emissions are shared objects; the worker receives their catalog index and looks up its own copy. */
export const lightFieldSource = ({ cell, light }: FieldSource): LightFieldSource => ({ cell, tone: tones.get(light)! })
export const fieldSource = ({ cell, tone }: LightFieldSource): FieldSource => ({ cell, light: lightEmissions[tone] })

/** Read voxels from column snapshots the way the world does: ocean outside the island, unknown where unloaded. */
export function snapshotReader(columns: ReadonlyMap<string, ColumnVoxels>, width: number, depth: number): BlockReader {
  return (x, y, z) => {
    if (!inBounds(x, y, z, width, depth)) return oceanBlock(y)
    const column = columns.get(columnKey(chunkOf(x), chunkOf(z)))
    return column ? columnVoxel(column, localOf(x), y, localOf(z)) : UNKNOWN
  }
}
