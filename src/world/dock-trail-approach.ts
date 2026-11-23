import { trailKey, type GradedTrail, type TrailCell, type TrailGround } from './graded-trail'
import type { Vec3 } from './grid'
import { searchTrail, type TrailSearchBudget } from './trail-route-search'

export interface DockTrailApproach {
  readonly cells: readonly TrailCell[]
  readonly path: readonly Vec3[]
}

const sameColumn = (x: number, z: number, point: Vec3) => x === point[0] && z === point[2]

/** Share a quiet stretch of existing approach where possible, leaving a flat junction. */
export function connectDockTrail(head: Vec3, grade: GradedTrail, connected: readonly (readonly Vec3[])[],
  cellAt: (x: number, z: number) => TrailCell | undefined, ground: TrailGround,
  budget: TrailSearchBudget, bypass?: (a: Vec3, b: Vec3, ground: TrailGround) => readonly TrailCell[] | undefined): DockTrailApproach | undefined {
  const [x, y, z] = grade.centers[0]
  const next = grade.centers[1]
  const foot: Vec3 = grade.axis === 0 ? [x - Math.sign(next[0] - x), y, z] : [x, y, z - Math.sign(next[2] - z)]
  const land: Vec3 = [head[0], head[1], head[2] - 1]
  const native = ground(foot[0], foot[2])
  if (!native || Math.abs(native[1] - y) > 8 || cellAt(foot[0], foot[2])) return
  if (!ground(land[0], land[2])) return

  const distance = ([px, , pz]: Vec3) => Math.abs(px - foot[0]) + Math.abs(pz - foot[2])
  const shared = new Map<number, { path: readonly Vec3[]; index: number }>()
  for (const path of connected) for (let i = 8; i < path.length - 8; i += 12) {
    const [x, , z] = path[i]
    if (cellAt(x, z)?.stair === undefined) shared.set(trailKey(x, z), { path, index: i })
  }
  const targets = [...shared.values()].sort((a, b) => distance(a.path[a.index]) - distance(b.path[b.index])).slice(0, 2)
  targets.push({ path: [land], index: 0 })
  for (const { path, index } of targets) {
    const target = path[index]
    if (grade.cells.has(trailKey(target[0], target[2]))) continue
    const available: TrailGround = (x, z) => {
      if (grade.cells.has(trailKey(x, z)) || (cellAt(x, z) && !sameColumn(x, z, target))) return
      return ground(x, z)
    }
    if (!available(target[0], target[2])) continue
    const long = distance(target) > 1500
    const route = searchTrail(foot, target, available, long ? 24 : 12, budget) ??
      searchTrail(foot, target, available, long ? 12 : 7, budget) ?? bypass?.(foot, target, available)
    if (!route) continue
    return { cells: route, path: [...path.slice(0, index), ...route.map(cell => cell.at).reverse(), grade.centers[0]] }
  }
}
