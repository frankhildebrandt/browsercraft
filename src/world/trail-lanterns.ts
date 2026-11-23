import { Block } from './block-ids'
import type { GradedTrail, TrailGround } from './graded-trail'
import { hashAt } from './noise'
import { TrailFixtures } from './trail-fixtures'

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

}
