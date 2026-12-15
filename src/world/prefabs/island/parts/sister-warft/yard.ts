import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { LONGHOUSE } from './longhouse'
import { WARFT, YARD } from './mound'

/** The sood: a bricked cistern beside the long house that takes the rain from its reed roof by a wooden gutter. */
export function cistern(p: PrefabBuilder) {
  const x = LONGHOUSE.x1 + 3, z = LONGHOUSE.ridge, { top } = WARFT
  p.box(x - 1, 0, z - 1, x + 1, YARD, z + 1, B.Brick)
  p.box(x, 1, z, x, top, z, B.Water)
  p.cell(x, YARD, z, B.Air)
  for (const side of [-1, 1]) p.box(x, YARD + 1, z + side, x, YARD + 2, z + side, B.OakFence)
  p.box(x, YARD + 3, z - 1, x, YARD + 3, z + 1, B.Driftwood)
  p.cell(x, YARD + 2, z, B.RopeCoil)
  p.box(x - 1, YARD + 2, z, x - 1, YARD + 2, LONGHOUSE.front + 1, B.OakHalf)
  p.box(x - 1, YARD, LONGHOUSE.front + 1, x - 1, YARD + 1, LONGHOUSE.front + 1, B.OakFence)
  p.workspot('water', x, z + 2, [x, z], YARD)
}

/** The messenger's stilts on either side of the long-house door, and the rope he was pulled out with. */
export function stilts(p: PrefabBuilder) {
  const z = LONGHOUSE.front + 1
  for (const x of [-2, 2]) p.box(x, YARD, z, x, YARD + 2, z, B.LarchFence)
  p.cell(-3, YARD, z, B.RopeCoil)
  p.cell(3, YARD, z, B.WoodenSeat)
}

/** A narrow bed of oats between the cottage gable and the edge of the plateau. */
export function oatBed(p: PrefabBuilder, { side }: { side: -1 | 1 }) {
  const z = Math.floor(WARFT.halfZ) - 1
  for (let k = 5; k <= 9; k++) {
    p.cell(side * k, WARFT.top, z, B.TilledEarth)
    p.cell(side * k, YARD, z, B.HarborOatPatch)
  }
  p.workspot('harvest', side * 3, z, [side * 5, z], YARD)
}
