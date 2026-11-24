import { Block } from './block-ids'
import type { GradedTrail, TrailGround } from './graded-trail'
import { hashAt } from './noise'
import { TrailFixtures } from './trail-fixtures'
import { trailVerge } from './trail-verge'
import type { Vec3 } from './grid'

/** Place a few lanterns on each selected section and share their blocks with distant rendering. */
export class TrailLanterns extends TrailFixtures {
  addSections(grade: GradedTrail, seed: number, ground: TrailGround) {
    for (let start = 10; start < grade.rows.length - 12; start += 32) {
      const [x, , z] = grade.rows[start].center
      const side = hashAt(x, 1510, z, seed) < .5 ? -1 : 1
      const block = hashAt(x, 1511, z, seed) < .25 ? Block.QuartzLantern : Block.CopperLantern
      for (const i of [start, start + 5, start + 10]) {
        const row = grade.rows[i]
        const [x, y, z] = row.cells[side > 0 ? row.cells.length - 1 : 0].at
        const base = ground(x + (grade.axis === 2 ? side : 0), z + (grade.axis === 0 ? side : 0))
        if (base && Math.abs(base[1] - y) <= 2) this.add(base, [Block.StoneFence, block])
      }
    }
  }

  /** Keep the whole route legible after dark, including approaches and shared junctions. */
  addGuideLights(path: readonly Vec3[], seed: number, ground: TrailGround, railing: TrailGround, spacing = 8) {
    for (let station = 3; station < path.length - 1; station += spacing) {
      for (let i = station; i <= Math.min(station + 2, path.length - 2); i++) {
        if (this.guideLight(path, i, seed, ground, railing)) break
      }
    }
  }

  private guideLight(path: readonly Vec3[], i: number, seed: number, ground: TrailGround, railing: TrailGround) {
    const [x, y, z] = path[i]
    for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) {
      if (this.has(x + dx, z + dz)) return true
    }
    const side = hashAt(x, 1510, z, seed) < .5 ? -1 : 1
    const lamp = hashAt(x, 1511, z, seed) < .25 ? Block.QuartzLantern : Block.CopperLantern
    for (let reach = 1; reach <= 5; reach++) {
      for (const [dx, dz] of trailVerge(path, i)) for (const bearing of [side, -side]) {
        const lx = x + dx * bearing * reach, lz = z + dz * bearing * reach
        const rail = railing(lx, lz)
        if (rail && Math.abs(rail[1] - y) <= 3) {
          this.add(rail, [lamp])
          return true
        }
        const base = ground(lx, lz)
        if (!base || base[1] > y + 3 || base[1] < y - 8) continue
        const support = Array<number>(Math.max(0, y - base[1])).fill(Block.Stone)
        this.add(base, [...support, Block.StoneFence, lamp])
        return true
      }
    }
    return false
  }
}
