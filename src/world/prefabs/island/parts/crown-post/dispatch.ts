import { POST_LIFT_RISE } from '../../../../../blocks/families/ferry-letter'
import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** A two-stop rope with a counterweighted locker hides the ferryman's lantern behind the lower lip. */
export function dispatchLine(p: PrefabBuilder) {
  const h = POST_LIFT_RISE
  p.box(-3, 0, 9, -1, 0, 11, B.RedwoodParquet)
  p.box(-3, 1, 9, -1, 1, 9, B.RedwoodBoards)
  p.cell(-2, 2, 9, B.FerryLetter)
  p.cell(-3, 2, 9, B.CopperLantern)
  p.cell(-1, 2, 9, B.ScrollCase)
  for (const x of [-3, -1]) {
    p.box(x, 2, 10, x, h + 4, 10, B.HempBridgeHanger)
    p.cell(x, h + 4, 9, B.BronzeMedallion)
    p.box(x, h + 1, 9, x, h + 3, 11, B.WoodPaneling)
    p.cell(x, h + 2, 9, B.ScrollCase)
    p.cell(x, h + 3, 9, B.ScrollCase)
  }
  p.box(-3, h + 1, 11, -1, h + 3, 11, B.WoodPaneling)
  p.box(-3, h + 3, 10, -1, h + 3, 11, B.PaintedCedar)
  p.box(-3, h + 4, 9, -1, h + 4, 10, B.RedwoodLog)
  p.cell(-2, h + 2, 10, B.RedwoodBoards)
  p.cell(-2, h + 2, 9, B.RopeCoil)
  p.cell(-2, h + 1, 9, B.PaintedCedar)
  p.treasure(-2, h + 1, 10, [{ id: B.CopperLantern, count: 1 }, { id: B.RopeCoil, count: 2 }])
  p.workspot('stock', -3, 11, [-2, 9], 1)
}
