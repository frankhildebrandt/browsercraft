import { Block } from './block-ids'
import { trailKey, type GradedTrail, type TrailGround, type TrailRow } from './graded-trail'
import type { Vec3 } from './grid'
import { TrailFixtures } from './trail-fixtures'

interface RailPost { readonly base: Vec3; readonly floor: number; readonly block: number; top: number }
const MAX_FOUNDATION = 9

function post(base: Vec3 | undefined, floor: number, block: number): RailPost | undefined {
  if (!base || base[1] > floor || floor - base[1] > MAX_FOUNDATION) return
  return { base, floor, block, top: floor + 1 }
}

/** Connect offset verges with corners and shared-height rail segments on stairs. */
export class TrailRails extends TrailFixtures {
  protect(grade: GradedTrail, ground: TrailGround) {
    const placements = new Map<number, RailPost>()
    for (const side of [-1, 1]) {
      let previous: RailPost | undefined
      for (const row of grade.rows.slice(6, -8)) {
        const next = this.edgePost(row, grade.axis, side, ground)
        if (previous && next) {
          const [px, , pz] = previous.base, [nx, , nz] = next.base
          const distance = Math.abs(nx - px) + Math.abs(nz - pz)
          const top = Math.max(previous.floor, next.floor) + 1
          const corner = distance === 2 ? post(ground(px, nz), top - 1, next.block) ??
            post(ground(nx, pz), top - 1, next.block) : undefined
          if (distance === 1 || corner) {
            this.extend(placements, previous, top)
            this.extend(placements, next, top)
            if (corner) this.extend(placements, corner, top)
          }
        }
        previous = next
      }
    }
    for (const { base, floor, block, top } of placements.values()) {
      const support = block === Block.RidgeHandrail ? Block.LarchLog : Block.Stone
      const foundation = Array<number>(floor - base[1]).fill(support)
      this.add(base, [...foundation, ...Array<number>(top - floor).fill(block)])
    }
  }

  private edgePost(row: TrailRow, axis: 0 | 2, side: number, ground: TrailGround) {
    const block = row.rail ?? (row.cells.length < 3 ? Block.RidgeRope : undefined)
    if (block === undefined) return
    const edge = side > 0 ? row.cells.at(-1)! : row.cells[0]
    const [x, y, z] = edge.at
    const base = ground(x + (axis === 2 ? side : 0), z + (axis === 0 ? side : 0))
    return post(base, y, block)
  }

  private extend(placements: Map<number, RailPost>, candidate: RailPost, top: number) {
    const [x, , z] = candidate.base
    const key = trailKey(x, z)
    const existing = placements.get(key)
    if (existing) existing.top = Math.max(existing.top, top)
    else placements.set(key, { ...candidate, top })
  }
}
