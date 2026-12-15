import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { chambers } from './chambers'
import { LaneFrame } from './frame'
import { lanefront } from './fronts'
import { carveHillside, laneStairs, meadowSteps } from './hillside'
import { meadowMarks, type Landmark } from './meadow'
import { LANES, LOWER, ROWS, UPPER, type Side } from './plan'

export interface LaneStyle {
  /** Block framing the real doors. */
  readonly frame: number
  readonly side: Side
  readonly landmark: Landmark
  /** Whether a way leads to the meadow. Without one the generator looks for another hillside. */
  readonly open: boolean
}

/**
 * A street of dwellings cut into a chalk slope in two steps. The roof of the lower row is the lane of the upper one
 * and the roof of the upper row is a meadow, where only chimneys and a belfry show that somebody lives below.
 */
export function boltLane(p: PrefabBuilder, { frame, side, landmark, open }: LaneStyle) {
  const f = new LaneFrame(p, side)
  carveHillside(f)
  chambers(f)
  lanefront(f, UPPER, frame)
  lanefront(f, LOWER, frame)
  laneStairs(f)
  meadowMarks(f, landmark)
  if (open) meadowSteps(f)
  lowerLaneGoods(f)
  f.workspot('watch', -10, ROWS.lowerFace + 1, [-10, ROWS.parapet], LANES.upper + 1)
  f.workspot('sweep', 4, 0, [5, 0], LANES.upper + 1)
}

/** Flour and firewood for the bakery wait by the parapet. Fennel grows in the dead end below the stair. */
function lowerLaneGoods(f: LaneFrame) {
  const y = LANES.lower + 1, z = ROWS.parapet + 1
  f.box(-14, y - 1, z, -9, y - 1, z, B.TilledEarth)
  f.box(-14, y, z, -9, y, z, f.p.palette.food.block)
  f.cell(-4, y, z, B.FreightCrate)
  f.cell(-3, y, z, B.FreightCrate)
  f.cell(-6, y, z, B.SplitFirewood)
  f.workspot('stock', -3, z + 1, [-3, z], y)
}
