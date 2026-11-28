import type { Vec3 } from '../../world/grid'
import { architectureDirections } from '../geometry'
import type { ArchitectureForm } from './architecture-form'

// Four tangent-like facets soften the junction of the two pitched faces.
const heights = [0, .19, .25, .19, 0] as const
const vertices: Vec3[] = heights.flatMap((h, i) => [[0, h, i / 4], [1, h, i / 4]] as Vec3[])
type Polygon = { corners: number[]; normal: Vec3; shade: number }
const polygons: Polygon[] = [{ corners: [0, 1, 9, 8], normal: [0, -1, 0], shade: .66 }]
for (let i = 0; i < 4; i++) {
  const n = i * 2
  polygons.push({ corners: [n + 2, n + 3, n + 1, n], normal: [0, 1, (heights[i] - heights[i + 1]) * 4], shade: 1 })
}
for (let i = 1; i < 4; i++) {
  polygons.push({ corners: [0, 2 * (i + 1), 2 * i], normal: [-1, 0, 0], shade: .81 },
    { corners: [1, 2 * i + 1, 2 * i + 3], normal: [1, 0, 0], shade: .94 })
}

function rotate([x, y, z]: Vec3, direction: number, extent: number): Vec3 {
  return direction % 2 ? [extent - z, y, x] : [x, y, z]
}

function profile(t: number) {
  return Math.min(...heights.slice(0, 4).map((h, i) => h + (t * 4 - i) * (heights[i + 1] - h)))
}

/** Mesh, picking and collision share the same convex cross section. */
export const roundedRidge: ArchitectureForm = {
  kind: 'roof', states: 4, output: 4, suffix: 'Rundfirst',
  slope: {
    vertices, edges: [[0, 8], [1, 9], ...heights.flatMap((_, i) => i === 4 ? [[8, 9]]
      : [[2 * i, 2 * i + 1], [2 * i, 2 * i + 2], [2 * i + 1, 2 * i + 3]])],
    faces: architectureDirections.map((_, d) => polygons.map(({ corners, normal, shade }) => ({
      vertices: corners.map(i => rotate(vertices[i], d, 1)),
      uv: corners.map(i => normal[1] ? [vertices[i][0], vertices[i][2]] : [vertices[i][2], vertices[i][1]]),
      normal: rotate(normal, d, 0), shade, alternateUv: false,
    }))),
    clearance(direction, min, max, cell) {
      const a = direction % 2 ? 0 : 2
      return profile(Math.max(min[a] - cell[a], Math.min(.5, max[a] - cell[a])))
    },
    intersect(direction, cell, origin, delta, start, end, axis) {
      const a = direction % 2 ? 0 : 2
      let enter = start, leave = end, slope = false
      for (let i = 0; i < 4; i++) {
        const m = 4 * (heights[i + 1] - heights[i])
        const gap = origin[1] - cell[1] - heights[i] - m * (origin[a] - cell[a] - i / 4)
        const rate = delta[1] - m * delta[a]
        if (Math.abs(rate) < 1e-10) {
          if (gap > 1e-9) return
        } else if (rate < 0 && -gap / rate >= enter) {
          enter = -gap / rate
          slope = true
        } else if (rate > 0) leave = Math.min(leave, -gap / rate)
      }
      if (enter <= leave + 1e-9) return { distance: enter, axis, slope }
    },
  },
}
