import type { Box } from '../construction'
import type { Vec3 } from '../grid'
import { ATLAS_SIZE, ATLAS_TILES, TILE_GUTTER, TILE_RESOLUTION, TILE_STRIDE } from '../atlas-layout'

export const FACES = [
  { normal: [-1, 0, 0], vertices: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], shade: .81 },
  { normal: [1, 0, 0], vertices: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], shade: .94 },
  { normal: [0, 0, -1], vertices: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], shade: .88 },
  { normal: [0, 0, 1], vertices: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], shade: .96 },
  { normal: [0, 1, 0], vertices: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], shade: 1 },
  { normal: [0, -1, 0], vertices: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], shade: .66 },
]
export const UV = [[0, 0], [1, 0], [1, 1], [0, 1]]

export interface SurfaceMesh {
  positions: Float32Array<ArrayBuffer>
  normals: Int8Array<ArrayBuffer>
  colors: Uint8Array<ArrayBuffer>
  uv: Float32Array<ArrayBuffer>
  indices: Uint32Array<ArrayBuffer>
}
export interface WaterMesh extends SurfaceMesh { depth: Float32Array<ArrayBuffer>; flow: Float32Array<ArrayBuffer> }
export interface SectionMesh {
  y: number
  land?: SurfaceMesh
  glass?: SurfaceMesh
  water?: WaterMesh
  grass?: Float32Array<ArrayBuffer>
  campfires?: Uint8Array<ArrayBuffer>
}

export class SurfaceBuffer {
  readonly positions: number[] = []
  readonly normals: number[] = []
  readonly colors: number[] = []
  readonly uv: number[] = []
  readonly indices: number[] = []

  pack(): SurfaceMesh | undefined {
    if (!this.indices.length) return
    return {
      positions: new Float32Array(this.positions), normals: new Int8Array(this.normals),
      colors: new Uint8Array(this.colors), uv: new Float32Array(this.uv), indices: new Uint32Array(this.indices),
    }
  }

  cuboid(x: number, y: number, z: number, [min, max]: Box,
    tileFor: (normal: number[]) => number | undefined) {
    for (const face of FACES) {
      const tile = tileFor(face.normal)
      if (tile === undefined) continue
      this.face([x, y, z], face.vertices.map(([vx, vy, vz]) =>
        [(vx ? max : min)[0], (vy ? max : min)[1], (vz ? max : min)[2]]), face.normal, tile, face.shade)
    }
  }

  face([x, y, z]: Vec3, vertices: readonly Vec3[],
    normal: number[], tile: number, brightness: number, uv = UV) {
    const u = tile % ATLAS_TILES * TILE_STRIDE + TILE_GUTTER
    const v = Math.floor(tile / ATLAS_TILES) * TILE_STRIDE + TILE_GUTTER
    const first = this.positions.length / 3
    const shade = Math.round(brightness * 255)
    for (const [corner, [vx, vy, vz]] of vertices.entries()) {
      this.positions.push(x + vx, y + vy, z + vz)
      this.normals.push(...normal)
      this.colors.push(shade, shade, shade)
      this.uv.push((u + uv[corner][0] * TILE_RESOLUTION) / ATLAS_SIZE,
        1 - (v + (1 - uv[corner][1]) * TILE_RESOLUTION) / ATLAS_SIZE)
    }
    this.indices.push(first, first + 1, first + 2)
    if (vertices.length === 4) this.indices.push(first, first + 2, first + 3)
  }
}
