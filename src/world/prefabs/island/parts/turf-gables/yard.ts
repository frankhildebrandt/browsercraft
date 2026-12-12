import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { stoneApproach } from '../entrance-steps'
import { FLANK, FRONT, moundTop } from './mound'

/** Last row of the yard, half its width, and the depth of the open meadow before it. */
export const YARD = { front: 12, half: 14, meadow: 12 } as const

/** Pave the yard along the gables, plant a bed in front of each parlour and keep the view of the row open. */
export function gableYard(p: PrefabBuilder, { growth }: { growth: number }) {
  const { front, half, meadow } = YARD
  for (let x = -FLANK; x <= FLANK; x++) for (let z: number = FRONT.facade; z <= front + meadow; z++) {
    if (moundTop(x, z) !== undefined) continue
    // Beyond the paving a grass bank takes the yard down to the meadow.
    const fall = Math.max(0, Math.abs(x) - half, z - front)
    const foot = p.ground(x, z) + 1
    if (-fall < foot) continue
    p.post(x, -fall, z, growth)
    if (!fall) p.cell(x, 0, z, Math.abs(x) === half || z === front ? B.LimestoneAshlar : B.GardenPaving)
    else if (Math.abs(x) === FLANK && -fall > foot) p.cell(x, foot, z, B.LimestoneAshlar)
  }
  for (const side of [-1, 1]) {
    const bed = side * 6
    p.box(bed - 2, 0, FRONT.facade + 1, bed + 2, 0, FRONT.facade + 2, growth)
    for (let x = bed - 2; x <= bed + 2; x++) p.cell(x, 1, FRONT.facade + 1, p.palette.food.block)
    p.workspot('harvest', bed, FRONT.facade + 2, [bed, FRONT.facade + 1], 1)
    p.cell(side * 10, 1, FRONT.facade + 1, side < 0 ? B.FreightCrate : B.SplitFirewood + p.rotation % 2)
  }
  p.cell(2, 1, FRONT.facade + 1, B.CeramicJug)
  p.workspot('water', 2, FRONT.facade + 2, [2, FRONT.facade + 1], 1)
  p.cell(-2, 1, FRONT.facade + 1, B.UpholsteredBench)
  // Claim the meadow as part of the site, so that no birches grow up in front of the gables.
  p.box(-half, 1, front + 1, half, 3, front + meadow, B.Air)
  stoneApproach(p, front + 1, { tread: B.LimestoneStairs, footing: B.LimestoneAshlar })
}
