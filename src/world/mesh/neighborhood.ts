import { blocks } from '../../blocks/catalog'
import { Block } from '../block-ids'
import { AREA, HEIGHT, MIN_Y, SIZE, columnIndex, localOf } from '../grid'
import { columnVoxel, implicitVoxel } from '../column-voxels'
import type { ColumnVoxels } from '../column-voxels'

export type MeshColumn = Uint16Array | ColumnVoxels
export type NeighborData = ReadonlyArray<MeshColumn | undefined>

export function sample(column: MeshColumn | undefined, x: number, y: number, z: number) {
  if (column instanceof Uint16Array) return column[columnIndex(x, y, z)] ?? (y < 0 ? Block.Base : Block.Air)
  return column ? columnVoxel(column, x, y, z) : implicitVoxel(y)
}

export function surrounding(column: MeshColumn, neighbors: NeighborData, x: number, y: number, z: number): number {
  if (y < MIN_Y) return Block.Base
  if (y >= HEIGHT) return Block.Air
  return sample(meshColumnAt(column, neighbors, x, z), localOf(x), y, localOf(z))
}

export function meshColumnAt(column: MeshColumn, neighbors: NeighborData, x: number, z: number) {
  const outX = x < 0 || x >= SIZE
  const outZ = z < 0 || z >= SIZE
  if (!outX && !outZ) return column
  const neighbor = outX && outZ ? 4 + Number(x >= SIZE) + Number(z >= SIZE) * 2 :
    outX ? Number(x >= SIZE) : 2 + Number(z >= SIZE)
  return neighbors[neighbor]
}

/** Include the untouched stone immediately bordering edited underground sections. */
export function visibleSections(column: MeshColumn, neighbors: NeighborData) {
  const surface = column instanceof Uint16Array ? column : column.data
  let last = surface.length - 1
  while (last >= 0 && surface[last] === Block.Air) last--
  const indices = new Set<number>()
  for (let cy = 0; cy * SIZE * AREA <= last; cy++) indices.add(cy)
  if (column instanceof Uint16Array) return indices
  if (surface.length < AREA || surface.subarray(0, AREA).some(id => !blocks[id]?.occludes)) indices.add(-1)
  for (const cy of column.sections.keys()) {
    indices.add(cy)
    if (cy < 0) {
      if ((cy - 1) * SIZE + SIZE > MIN_Y) indices.add(cy - 1)
      if (cy + 1 < 0) indices.add(cy + 1)
    }
  }
  for (const neighbor of neighbors) {
    if (!neighbor || neighbor instanceof Uint16Array) continue
    for (const cy of neighbor.sections.keys()) if (cy < 0) indices.add(cy)
  }
  let lowest = 0
  let highest = MIN_Y
  for (const source of [column, ...neighbors]) {
    if (!source) continue
    const floor = source instanceof Uint16Array ? undefined : source.oceanFloor
    if (!floor) highest = 0
    else for (const y of floor) {
      lowest = Math.min(lowest, y)
      highest = Math.max(highest, y)
    }
  }
  // Include both sides of submerged cliffs, even when neither chunk has been edited.
  if (lowest < 0) {
    for (let cy = Math.floor(lowest / SIZE); cy <= Math.floor(Math.min(-1, highest) / SIZE); cy++) indices.add(cy)
  }
  return [...indices].sort((a, b) => a - b)
}
