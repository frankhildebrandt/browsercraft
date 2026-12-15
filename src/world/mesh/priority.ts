import { nearLayer, skylineLayers } from 'slop3.js/voxel/skyline'
import { SIZE } from '../grid'
import { WATERLINE } from '../ocean'
import { visibleSections } from './neighborhood'
import type { MeshColumn, NeighborData } from './neighborhood'

const CAMERA_BAND = 2

export const nearMeshHeight = (section: number, y: number) => nearLayer(section, y, SIZE, CAMERA_BAND)

/** Mesh the skyline, coast and the camera's own height band before deeper sections. */
export function meshLayers(data: MeshColumn, neighbors: NeighborData, y: number) {
  return skylineLayers(SIZE, WATERLINE, data, neighbors, visibleSections(data, neighbors), y, CAMERA_BAND)
}
