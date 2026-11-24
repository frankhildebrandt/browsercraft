import { Block } from './block-ids'
import { veinBlock } from './geology'
import type { ColumnGeology } from './geology'
import { AREA, MIN_Y, SIZE, chunkOf, columnIndex, localOf } from './grid'

type Voxels = Uint16Array<ArrayBuffer>

export interface ColumnVoxels {
  data: Voxels
  sections: Map<number, Voxels>
  geology?: ColumnGeology
  oceanFloor?: Int16Array<ArrayBuffer>
}

/** Keep whole sections up to the highest occupied voxel so taller edits can remain sparse. */
export function usedSurfaceVoxels(data: Uint16Array) {
  let last = data.length - 1
  while (last >= 0 && data[last] === Block.Air) last--
  const section = AREA * SIZE
  return Math.min(data.length, Math.ceil((last + 1) / section) * section)
}

export function implicitVoxel(y: number) {
  if (y <= MIN_Y) return Block.Base
  return y < 0 ? Block.Stone : Block.Air
}

function unmodifiedVoxel({ geology, oceanFloor }: Pick<ColumnVoxels, 'geology' | 'oceanFloor'>, x: number, y: number, z: number) {
  const floor = y < 0 ? oceanFloor?.[x + z * SIZE] : undefined
  if (floor !== undefined && floor < 0 && y > MIN_Y && y >= floor) return y === floor ? Block.Sand : Block.Water
  const base = implicitVoxel(y)
  return geology && base === Block.Stone ? veinBlock(geology.x + x, y, geology.z + z, base, geology) : base
}

export function columnVoxel(column: Partial<Pick<ColumnVoxels, 'data' | 'geology' | 'oceanFloor'>> & Pick<ColumnVoxels, 'sections'>,
  x: number, y: number, z: number): number {
  return column.data?.[columnIndex(x, y, z)] ?? column.sections.get(chunkOf(y))?.[columnIndex(x, localOf(y), z)] ??
    unmodifiedVoxel(column, x, y, z)
}

export function writeColumnVoxel(column: ColumnVoxels, x: number, y: number, z: number, id: number) {
  const address = columnIndex(x, y, z)
  if (address >= 0 && address < column.data.length) {
    column.data[address] = id
    return
  }
  const cy = chunkOf(y)
  let section = column.sections.get(cy)
  if (!section) {
    if (id === unmodifiedVoxel(column, x, y, z)) return
    section = new Uint16Array(AREA * SIZE)
    if (cy < 0) {
      for (let row = 0; row < SIZE; row++) {
        const height = cy * SIZE + row
        if (!column.geology && !column.oceanFloor) section.fill(implicitVoxel(height), row * AREA, (row + 1) * AREA)
        else for (let cell = 0; cell < AREA; cell++) {
          section[row * AREA + cell] = unmodifiedVoxel(column, cell % SIZE, height, Math.floor(cell / SIZE))
        }
      }
    }
    column.sections.set(cy, section)
  }
  section[columnIndex(x, localOf(y), z)] = id
}

export function columnBuffers(column: ColumnVoxels): ArrayBuffer[] {
  const buffers = [column.data.buffer, ...Array.from(column.sections.values(), section => section.buffer)]
  if (column.oceanFloor) buffers.push(column.oceanFloor.buffer)
  return buffers
}
