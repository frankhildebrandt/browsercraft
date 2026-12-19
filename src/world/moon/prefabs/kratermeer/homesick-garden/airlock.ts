import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { pane, Side, turned } from '../../drawing/bearings'
import { DOME_HALF } from './dome'

/** The outer threshold of the airlock, three blocks in front of the glass. */
const THRESHOLD = DOME_HALF + 3

/** A short pressure tunnel through the glass, three blocks high inside and open at both ends. */
export function airlock(p: PrefabBuilder) {
  p.box(-2, 0, DOME_HALF, 2, 0, THRESHOLD, B.TinPlate)
  p.box(-2, 1, DOME_HALF, 2, 3, THRESHOLD, B.WhiteStrake)
  p.box(-1, 4, DOME_HALF, 1, 4, THRESHOLD, B.WhiteStrake)
  p.box(-2, 4, DOME_HALF, -2, 4, THRESHOLD, turned(p, B.SheetPitch, Side.right))
  p.box(2, 4, DOME_HALF, 2, 4, THRESHOLD, turned(p, B.SheetPitch, Side.left))
  p.box(-1, 1, DOME_HALF, 1, 3, THRESHOLD, B.Air)
  for (const x of [-2, 2]) {
    p.box(x, 1, THRESHOLD, x, 3, THRESHOLD, B.FunnelPlate)
    p.cell(x, 2, DOME_HALF + 1, pane(p, B.WhitePorthole, true))
  }
  p.cell(0, 3, DOME_HALF + 1, B.ElectricLamp)
  for (const x of [-2, 2]) p.cell(x, 1, THRESHOLD + 1, B.QuartzLantern)
  p.access(0, THRESHOLD + 1)
}

/** Air and water for one gardener: two round-topped tanks with a pipe into the glass. */
export function lifeSupport(p: PrefabBuilder) {
  for (const z of [-2, 1]) {
    p.box(DOME_HALF + 2, 0, z, DOME_HALF + 3, 2, z + 1, B.WhiteStrake)
    p.box(DOME_HALF + 2, 2, z, DOME_HALF + 3, 2, z + 1, B.FunnelPlate)
    p.box(DOME_HALF + 2, 3, z, DOME_HALF + 2, 3, z + 1, turned(p, B.SheetPitch, Side.right))
    p.box(DOME_HALF + 3, 3, z, DOME_HALF + 3, 3, z + 1, turned(p, B.SheetPitch, Side.left))
    p.cell(DOME_HALF + 1, 1, z, B.EngineCasting)
  }
}
