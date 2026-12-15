import { SurfaceBuffer as VoxelBuffer, type SurfaceMesh as VoxelMesh } from 'slop3.js/voxel/surfaces'
import { boxFaces as FACES } from '../../blocks/geometry'
import { ATLAS_TILES, TILE_GUTTER, TILE_RESOLUTION } from '../atlas-layout'

export { quadUV as UV } from 'slop3.js/voxel/surfaces'
export { FACES }

export const atlas = { tilesPerSide: ATLAS_TILES, tileSize: TILE_RESOLUTION, gutter: TILE_GUTTER }

/** Share the block catalog's face order, directional shades and padded atlas across all game meshes. */
export class SurfaceBuffer extends VoxelBuffer {
  constructor() { super(FACES, atlas) }
}

export interface SurfaceMesh extends VoxelMesh {
  skylight?: Uint8Array<ArrayBuffer>
}

export interface WaterMesh extends SurfaceMesh {
  depth: Float32Array<ArrayBuffer>
  /** Horizontal current and splash amount. A negative splash marks a supported surface step. */
  flow: Float32Array<ArrayBuffer>
  swell: Uint8Array<ArrayBuffer>
}
export interface SectionMesh {
  y: number
  land?: SurfaceMesh
  glass?: SurfaceMesh
  water?: WaterMesh
  openSea?: boolean
  grass?: Float32Array<ArrayBuffer>
  campfires?: Uint8Array<ArrayBuffer>
  millDrives?: Uint8Array<ArrayBuffer>
  /** Cells of liner machinery the renderer animates: x, row, z and a kind from `linerWorksKind`. */
  linerWorks?: Uint8Array<ArrayBuffer>
}
