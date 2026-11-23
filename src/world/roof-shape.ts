import { architectureDirections } from './architecture-blocks'
import type { Vec3 } from './grid'

export const roofVertices: readonly Vec3[] = [[0, 0, 0], [1, 0, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]]
export const roofFaces = [
  { corners: [0, 1, 3, 2], normal: [0, -1, 0], shade: .66 },
  { corners: [0, 2, 4], normal: [-1, 0, 0], shade: .81 },
  { corners: [3, 1, 5], normal: [1, 0, 0], shade: .94 },
  { corners: [2, 3, 5, 4], normal: [0, 0, 1], shade: .93 },
  { corners: [4, 5, 1, 0], normal: [0, 1, -1], shade: 1 },
] satisfies { corners: number[]; normal: Vec3; shade: number }[]
export const roofEdges = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 4], [3, 5], [4, 5]]

export function orientRoof(point: Vec3, direction: number, center = .5): Vec3 {
  const [x, y, z] = point
  if (direction === 1) return [2 * center - z, y, x]
  if (direction === 2) return [2 * center - x, y, 2 * center - z]
  if (direction === 3) return [z, y, 2 * center - x]
  return point
}

function rise(direction: number, x: number, z: number) {
  const [dx, dz] = architectureDirections[direction]
  return dx * x + dz * z
}

const roofHeight = (direction: number, x: number, z: number) => .5 + rise(direction, x - .5, z - .5)

/** The highest point of the slope within an overlapping footprint. */
export function roofClearance(direction: number, min: Vec3, max: Vec3, cell: Vec3) {
  const [dx, dz] = architectureDirections[direction]
  const limit = (axis: number, forward: number) =>
    forward > 0 ? Math.min(1, max[axis] - cell[axis]) : Math.max(0, min[axis] - cell[axis])
  return roofHeight(direction, limit(0, dx), limit(2, dz))
}

/** Clip the time spent in this voxel against the plane above the solid roof. */
export function intersectRoof(direction: number, cell: Vec3, origin: Vec3, delta: Vec3,
  start: number, end: number, axis: number) {
  const [x, y, z] = cell
  const change = delta[1] - rise(direction, delta[0], delta[2])
  const gap = origin[1] - y - roofHeight(direction, origin[0] - x, origin[2] - z) + start * change
  if (gap <= 1e-9) return { distance: start, axis, slope: Math.abs(gap) <= 1e-9 && change < 0 }
  if (change >= 0) return
  const time = start - gap / change
  if (time <= end + 1e-9) return { distance: Math.min(end, time), axis, slope: true }
}
