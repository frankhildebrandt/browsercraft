import type { Vec3 } from '../world/grid'
import type { SurfaceName } from './block-surface'

export type Box = readonly [min: Vec3, max: Vec3]
export const unitBox: Box = [[0, 0, 0], [1, 1, 1]]

export interface Face { normal: Vec3; vertices: readonly Vec3[]; shade: number }

export const boxFaces: readonly Face[] = [
  { normal: [-1, 0, 0], vertices: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], shade: .81 },
  { normal: [1, 0, 0], vertices: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], shade: .94 },
  { normal: [0, 0, -1], vertices: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], shade: .88 },
  { normal: [0, 0, 1], vertices: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], shade: .96 },
  { normal: [0, 1, 0], vertices: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], shade: 1 },
  { normal: [0, -1, 0], vertices: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], shade: .66 },
]

export interface MountedPart { box: Box; surface: SurfaceName; tilted?: boolean }
export interface MountedModel {
  readonly parts: readonly MountedPart[]
  readonly bounds: readonly Box[]
  readonly flame?: Vec3
  point(vertex: Vec3, tilted: boolean): Vec3
  normal(vector: Vec3, tilted: boolean): Vec3
}

/** Enclose all parts of a block in one axis-aligned box. */
export function enclosingBox(parts: readonly Box[]): Box {
  const hull: Box = [[1, 1, 1], [0, 0, 0]]
  for (const [min, max] of parts) for (let axis = 0; axis < 3; axis++) {
    hull[0][axis] = Math.min(hull[0][axis], min[axis])
    hull[1][axis] = Math.max(hull[1][axis], max[axis])
  }
  return hull
}

export const architectureDirections: ReadonlyArray<readonly [dx: number, dz: number]> = [[0, 1], [-1, 0], [0, -1], [1, 0]]

export const transpose = ([[x0, y0, z0], [x1, y1, z1]]: Box): Box => [[z0, y0, x0], [z1, y1, x1]]
export const oriented = (box: Box, direction: number) => direction % 2 ? transpose(box) : box
