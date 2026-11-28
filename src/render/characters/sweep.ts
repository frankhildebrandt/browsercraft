import { Vector3 } from 'three'
import type { Vec3 } from '../../world/grid'
import type { MeshTemplate } from './pixel-mesh'

/** One station of a swept strand: its center, the direction its flat side faces, and its half sizes. */
export interface Station {
  center: Vec3
  /** Direction the broad side of the cross-section faces, e.g. away from the scalp. */
  facing: Vec3
  width: number
  thickness: number
  swatch?: number
}

/**
 * Sweep a flattened elliptical cross-section along the stations into a closed tube.
 * The last station may have zero size to end in a point, like the tip of a lock of hair.
 */
export function sweep(stations: readonly Station[], sides = 8): MeshTemplate {
  const points: number[] = []
  const triangles: number[] = []
  const tangent = new Vector3(), across = new Vector3(), up = new Vector3(), facing = new Vector3()
  for (const [index, { center, width, thickness, facing: face }] of stations.entries()) {
    const next = stations[Math.min(index + 1, stations.length - 1)].center
    const previous = stations[Math.max(index - 1, 0)].center
    tangent.set(next[0] - previous[0], next[1] - previous[1], next[2] - previous[2]).normalize()
    facing.set(...face)
    across.crossVectors(tangent, facing).normalize()
    up.crossVectors(across, tangent).normalize()
    for (let side = 0; side < sides; side++) {
      const angle = side / sides * Math.PI * 2
      const a = Math.cos(angle) * width, b = Math.sin(angle) * thickness
      points.push(center[0] + across.x * a + up.x * b, center[1] + across.y * a + up.y * b, center[2] + across.z * a + up.z * b)
    }
  }
  for (let row = 0; row < stations.length - 1; row++) {
    const swatch = stations[row].swatch ?? 0
    for (let side = 0; side < sides; side++) {
      const a = row * sides + side, b = row * sides + (side + 1) % sides
      triangles.push(a, b + sides, b, swatch, a, a + sides, b + sides, swatch)
    }
  }
  for (const [row, upward] of [[0, false], [stations.length - 1, true]] as const) {
    const first = row * sides
    for (let side = 1; side < sides - 1; side++) {
      triangles.push(first, upward ? first + side + 1 : first + side, upward ? first + side : first + side + 1, stations[row].swatch ?? 0)
    }
  }
  return { points, triangles }
}
