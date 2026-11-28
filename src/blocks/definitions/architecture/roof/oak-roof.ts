import { Block } from '../../../../world/block-ids'
import type { Vec3 } from '../../../../world/grid'
import { ArchitecturalBlock, type ArchitectureForm } from '../../../families/architectural-block'
import { architectureDirections } from '../../../geometry'

const roofVertices: readonly Vec3[] = [[0, 0, 0], [1, 0, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]]
const roofFaces = [
  { corners: [0, 1, 3, 2], normal: [0, -1, 0], shade: .66 },
  { corners: [0, 2, 4], normal: [-1, 0, 0], shade: .81 },
  { corners: [3, 1, 5], normal: [1, 0, 0], shade: .94 },
  { corners: [2, 3, 5, 4], normal: [0, 0, 1], shade: .93 },
  { corners: [4, 5, 1, 0], normal: [0, 1, -1], shade: 1 },
] satisfies { corners: number[]; normal: Vec3; shade: number }[]
const roofEdges = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 4], [3, 5], [4, 5]]

function orientRoof(point: Vec3, direction: number, center = .5): Vec3 {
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
function roofClearance(direction: number, min: Vec3, max: Vec3, cell: Vec3) {
  const [dx, dz] = architectureDirections[direction]
  const limit = (axis: number, forward: number) =>
    forward > 0 ? Math.min(1, max[axis] - cell[axis]) : Math.max(0, min[axis] - cell[axis])
  return roofHeight(direction, limit(0, dx), limit(2, dz))
}

/** Clip the time spent in this voxel against the plane above the solid roof. */
function intersectRoof(direction: number, cell: Vec3, origin: Vec3, delta: Vec3,
  start: number, end: number, axis: number) {
  const [x, y, z] = cell
  const change = delta[1] - rise(direction, delta[0], delta[2])
  const gap = origin[1] - y - roofHeight(direction, origin[0] - x, origin[2] - z) + start * change
  if (gap <= 1e-9) return { distance: start, axis, slope: Math.abs(gap) <= 1e-9 && change < 0 }
  if (change >= 0) return
  const time = start - gap / change
  if (time <= end + 1e-9) return { distance: Math.min(end, time), axis, slope: true }
}

export const roofForm: ArchitectureForm = {
  kind: 'roof', states: 4, output: 4, suffix: 'schindeldach',
  slope: {
    parallelSides: true, vertices: roofVertices, edges: roofEdges, clearance: roofClearance, intersect: intersectRoof,
    faces: architectureDirections.map((_, direction) => roofFaces.map(face => ({
      normal: orientRoof(face.normal, direction, 0), shade: face.shade,
      vertices: face.corners.map(index => orientRoof(roofVertices[index], direction)),
      alternateUv: face.normal[0] > 0,
    }))),
  },
  coversFace: (direction, [dx, dy, dz]) => {
    const [rx, rz] = architectureDirections[direction]
    return dy > 0 || (dy === 0 && dx === -rx && dz === -rz)
  },
}

export default new ArchitecturalBlock(Block.OakRoof, 'Eichenschindeldach', '#b98553', roofForm, Block.Boards, {
  wood: true,
})
