import type { Vec3 } from '../../world/grid'
import type { ArchitectureForm } from './architecture-form'

const vertices: Vec3[] = [
  [0, 0, 0], [1, 0, 0], [0, 0, 1], [1, 0, 1],
  [1, 1, 0], [0, 1, 1], [1, 1, 1],
]
type Polygon = [corners: number[], normal: Vec3, shade: number]
const toe: Polygon[] = [
  [[1, 3, 2], [0, -1, 0], .66], [[3, 1, 6], [1, 0, 0], .94],
  [[2, 3, 6], [0, 0, 1], .93], [[2, 6, 1], [-1, 1, -1], 1],
]
const heel: Polygon[] = [
  [[0, 1, 3, 2], [0, -1, 0], .66], [[0, 2, 5], [-1, 0, 0], .81],
  [[1, 0, 4], [0, 0, -1], .88], [[3, 1, 4, 6], [1, 0, 0], .94],
  [[2, 3, 6, 5], [0, 0, 1], .93], [[5, 6, 4], [0, 1, 0], 1],
  [[0, 5, 4], [-1, 1, -1], 1],
]
const uphill = [[1, 1], [-1, 1], [-1, -1], [1, -1]] as const

function rotate([x, y, z]: Vec3, turns: number, side: number): Vec3 {
  if (turns === 1) return [side - z, y, x]
  if (turns === 2) return [side - x, y, side - z]
  if (turns === 3) return [z, y, side - x]
  return [x, y, z]
}

/** Clip a cube at y = x + z - offset. Both halves share a plane across the layer boundary. */
function diagonalRoof(offset: 0 | 1): ArchitectureForm {
  const polygons = offset ? toe : heel
  const edges = new Map<string, number[]>()
  for (const [corners] of polygons) corners.forEach((a, i) => {
    const b = corners[(i + 1) % corners.length]
    edges.set([Math.min(a, b), Math.max(a, b)].join(','), [a, b])
  })
  function height(x: number, z: number, dx: number, dz: number) {
    return 1 - offset + dx * (x - .5) + dz * (z - .5)
  }
  return {
    kind: 'roof', states: 4, output: 4, suffix: 'Gratbahn',
    coversFace: (direction, [x, y, z]) => !offset && (y > 0 || x === -uphill[direction][0] || z === -uphill[direction][1]),
    slope: {
      vertices, edges: [...edges.values()],
      faces: uphill.map((_, direction) => polygons.map(([corners, normal, shade]) => {
        const points = corners.map(i => rotate(vertices[i], direction, 1))
        const faceNormal = rotate(normal, direction, 0)
        return { vertices: points, normal: faceNormal, shade, alternateUv: false,
          uv: points.map(([x, y, z]) => faceNormal[1] ? [x, z] : [faceNormal[0] ? z : x, y]) }
      })),
      clearance(direction, min, max, cell) {
        const [dx, dz] = uphill[direction]
        const x = dx > 0 ? Math.min(1, max[0] - cell[0]) : Math.max(0, min[0] - cell[0])
        const z = dz > 0 ? Math.min(1, max[2] - cell[2]) : Math.max(0, min[2] - cell[2])
        const h = height(x, z, dx, dz)
        return h <= 0 ? -Infinity : Math.min(1, h)
      },
      intersect(direction, cell, origin, delta, start, end, axis) {
        const [dx, dz] = uphill[direction]
        const rate = delta[1] - dx * delta[0] - dz * delta[2]
        const gap = origin[1] - cell[1] - height(origin[0] - cell[0], origin[2] - cell[2], dx, dz) + start * rate
        if (gap <= 1e-9) return { distance: start, axis, slope: Math.abs(gap) < 1e-9 && rate < 0 }
        if (rate >= 0) return
        const distance = start - gap / rate
        if (distance <= end + 1e-9) return { distance: Math.min(distance, end), axis, slope: true }
      },
    },
  }
}

export const diagonalToe = diagonalRoof(1)
export const diagonalHeel = diagonalRoof(0)
