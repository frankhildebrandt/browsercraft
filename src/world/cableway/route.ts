import type { Vec3 } from '../grid'

/** Height of the running rope above the cabin floor, including room for the downhill roof corner. */
export const CABLEWAY_ROPE_HEIGHT = 5

export interface CablewayRoute {
  id: number
  name: string
  /** Feet of a passenger in a docked cabin. */
  valley: Vec3
  mountain: Vec3
  /** Natural summit block, before building the terminal. */
  summit: Vec3
  /** Cable attachments, including both terminals, in travel order. */
  nodes: Vec3[]
  /** Floor blocks leading from the platforms to the valley and summit respectively. */
  approaches?: Vec3[][]
}

export function spanPoint(a: Vec3, b: Vec3, t: number): Vec3 {
  const sag = Math.min(16, Math.hypot(b[0] - a[0], b[2] - a[2]) * .026)
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * sag * t * (1 - t), a[2] + (b[2] - a[2]) * t]
}

/** Sample the same suspended rope for the cabin, renderer and route survey. */
export function cablePoint(route: CablewayRoute, progress: number): Vec3 {
  const { nodes, valley, mountain } = route
  if (progress <= 0) return [...nodes[0]]
  if (progress >= 1) return [...nodes[nodes.length - 1]]
  const total = Math.hypot(mountain[0] - valley[0], mountain[2] - valley[2])
  const distance = progress * total
  let start = 0
  for (let i = 1; i < nodes.length; i++) {
    const a = nodes[i - 1], b = nodes[i]
    const end = Math.hypot(b[0] - valley[0], b[2] - valley[2])
    if (distance <= end || i === nodes.length - 1) return spanPoint(a, b, Math.min(1, (distance - start) / (end - start)))
    start = end
  }
  return [...nodes[0]]
}
