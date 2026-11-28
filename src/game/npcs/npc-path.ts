import type { BlockReader, Vec3 } from '../../world/grid'
import { standHeight } from './npc-ground'

/** The square of columns an NPC may walk in: up to `radius` columns from the column of `center`. */
export interface WalkArea { readonly center: Vec3; readonly radius: number }

interface WalkNode { readonly at: Vec3; readonly from?: WalkNode }

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const
const CORNERS = [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const

const nodeKey = ([x, y, z]: Vec3) => `${Math.floor(x)},${Math.round(y * 8)},${Math.floor(z)}`

function inside({ center, radius }: WalkArea, [x, , z]: Vec3) {
  return Math.max(Math.abs(Math.floor(x) - Math.floor(center[0])), Math.abs(Math.floor(z) - Math.floor(center[2]))) <= radius
}

/** The stand one column over from `at`, reachable with a single step up or down. */
function neighbour(read: BlockReader, [x, y, z]: Vec3, dx: number, dz: number): Vec3 | undefined {
  const cx = Math.floor(x) + dx, cz = Math.floor(z) + dz
  const feet = standHeight(read, cx, cz, y)
  return feet === undefined ? undefined : [cx + .5, feet, cz + .5]
}

/** Stands next to `at`; a diagonal step needs both sides it cuts past to be walkable, so no corner is clipped. */
function steps(read: BlockReader, at: Vec3): Vec3[] {
  const sides = SIDES.map(([dx, dz]) => neighbour(read, at, dx, dz))
  const corners = CORNERS.filter(([dx, dz]) => sides[dx > 0 ? 0 : 1] && sides[dz > 0 ? 2 : 3])
    .map(([dx, dz]) => neighbour(read, at, dx, dz))
  return [...sides, ...corners].filter((stand): stand is Vec3 => stand !== undefined)
}

/** Breadth-first search over the stands of `area` from `start`; stops early at the first stand `goal` accepts. */
function explore(read: BlockReader, start: Vec3, area: WalkArea, goal?: (at: Vec3) => boolean) {
  const nodes: WalkNode[] = [{ at: start }]
  const seen = new Set([nodeKey(start)])
  for (const node of nodes) {
    if (node !== nodes[0] && goal?.(node.at)) return { nodes, found: node }
    for (const at of steps(read, node.at)) {
      const key = nodeKey(at)
      if (seen.has(key) || !inside(area, at)) continue
      seen.add(key)
      nodes.push({ at, from: node })
    }
  }
  return { nodes }
}

/** Waypoints from the stand after the start up to `node`. */
function route(node: WalkNode): Vec3[] {
  const path: Vec3[] = []
  for (let step: WalkNode | undefined = node; step?.from; step = step.from) path.push(step.at)
  return path.reverse()
}

/** Waypoints from `from` to the stand at `to` inside `area`, or undefined when it cannot be reached on foot. */
export function findPath(read: BlockReader, from: Vec3, to: Vec3, area: WalkArea): Vec3[] | undefined {
  const target = nodeKey(to)
  const { found } = explore(read, from, area, at => nodeKey(at) === target)
  return found && route(found)
}

/**
 * Waypoints to a stand inside `area` at least `minDistance` columns away from `from`, chosen by `roll` in [0, 1)
 * among all reachable stands; undefined when no such stand is reachable.
 */
export function wanderPath(read: BlockReader, from: Vec3, area: WalkArea, roll: number, minDistance: number): Vec3[] | undefined {
  const far = explore(read, from, area).nodes.filter(({ at }) => Math.hypot(at[0] - from[0], at[2] - from[2]) >= minDistance)
  const target = far[Math.floor(roll * far.length)]
  return target && route(target)
}
