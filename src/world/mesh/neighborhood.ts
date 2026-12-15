import { visibleLayers } from 'slop3.js/voxel/layers'
import { neighborAt } from 'slop3.js/voxel/neighborhood'
import { OCCLUDES } from './occlusion'
import { Block } from '../block-ids'
import { MIN_Y, SIZE, columnIndex } from '../grid'
import { columnVoxel, implicitVoxel } from '../column-voxels'
import type { ColumnVoxels } from '../column-voxels'

export type MeshColumn = Uint16Array | ColumnVoxels
export type NeighborData = ReadonlyArray<MeshColumn | undefined>

export function sample(column: MeshColumn | undefined, x: number, y: number, z: number) {
  if (column instanceof Uint16Array) return column[columnIndex(x, y, z)] ?? (y < 0 ? Block.Base : Block.Air)
  return column ? columnVoxel(column, x, y, z) : implicitVoxel(y)
}

export function meshColumnAt(column: MeshColumn, neighbors: NeighborData, x: number, z: number) {
  return neighborAt(SIZE, column, neighbors, x, z)
}

function layers(source: MeshColumn) {
  if (source instanceof Uint16Array) return source
  return { data: source.data, sections: source.sections, floor: source.oceanFloor }
}

/** Include the untouched stone immediately bordering edited underground sections. */
export function visibleSections(column: MeshColumn, neighbors: NeighborData) {
  return visibleLayers(SIZE, MIN_Y, OCCLUDES, layers(column), neighbors.map(c => c && layers(c)))
}
