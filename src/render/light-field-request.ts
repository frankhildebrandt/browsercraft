import { lightEmissions } from '../blocks/catalog'
import type { LightEmission } from '../blocks/light'
import { columnVoxel, type ColumnVoxels } from '../world/column-voxels'
import { UNKNOWN, chunkOf, columnIndex, columnKey, inBounds, localOf } from '../world/grid'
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

/** Index the live or transferred columns once per volume instead of looking up a string key for each voxel. */
export function lightFieldReader(columns: ReadonlyMap<string, LightColumn>, [ox, , oz]: Vec3, side: number,
  width: number, depth: number): BlockReader {
  const firstX = chunkOf(ox), firstZ = chunkOf(oz)
  const lastX = chunkOf(ox + side - 1), lastZ = chunkOf(oz + side - 1)
  const stride = lastX - firstX + 1
  const grid: (LightColumn | undefined)[] = []
  for (let z = firstZ; z <= lastZ; z++) {
    for (let x = firstX; x <= lastX; x++) grid.push(columns.get(columnKey(x, z)))
  }
  return (x, y, z) => {
    if (!inBounds(x, y, z, width, depth)) return oceanBlock(y)
    const column = grid[(chunkOf(z) - firstZ) * stride + chunkOf(x) - firstX]
    if (!column?.data) return UNKNOWN
    const lx = localOf(x), lz = localOf(z)
    return column.flow?.get(columnIndex(lx, y, lz)) ?? columnVoxel(column, lx, y, lz)
  }
}
