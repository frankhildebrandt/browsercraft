import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { stoneApproach } from '../entrance-steps'
import { saddleRoof, type Covering } from './covering'
import { TOWER, timberCourse } from './shaft'

/** Depth of the forecourt and the outer edge of the drying shed beside the tower. */
const YARD = { front: 7, shed: 11, half: 3 } as const

/**
 * The paved forecourt on the uphill side and the open shed where the boards season, on the side `side` of the
 * tower (-1 west, 1 east). Steps lead from the forecourt to the public approach.
 */
export function joinersYard(p: PrefabBuilder, { side, covering }: { side: -1 | 1; covering: Covering }) {
  const { plinth } = TOWER
  for (let a = -plinth; a <= YARD.shed; a++) {
    const front = a <= plinth ? plinth + 1 : -YARD.half
    for (let z = front; z <= YARD.front; z++) p.post(side * a, 0, z, B.CutStone)
  }
  for (const x of [-plinth, plinth]) {
    p.cell(x, 1, YARD.front, B.SlateAshlar)
    p.cell(x, 2, YARD.front, B.CopperLantern)
  }
  dryingShed(p, side, covering)
  stoneApproach(p, YARD.front + 1, { tread: B.SlateAshlarStairs, footing: B.BlueSlate })
}

/** A shed open to the forecourt whose saddle runs from the tower to a banded gable wall. */
function dryingShed(p: PrefabBuilder, side: -1 | 1, covering: Covering) {
  const { plinth } = TOWER
  const { shed, half } = YARD
  const eave = 5
  for (let y = 1; y < eave; y++) {
    const course = timberCourse(y) ? B.CedarBoards : B.LimestoneAshlar
    p.box(side * plinth, y, -half, side * shed, y, -half, course)
    p.box(side * shed, y, -half, side * shed, y, half, course)
  }
  for (const a of [plinth, shed - half, shed]) p.box(side * a, 1, half, side * a, eave - 1, half, B.CedarLog)
  for (let z = -half; z <= half; z++) p.box(side * shed, eave, z, side * shed, eave + half - Math.abs(z), z, B.CedarBoards)
  const [x0, x1] = side > 0 ? [plinth, shed + 1] : [-shed - 1, -plinth]
  saddleRoof(p, covering, { x0, x1, half: half + 1, y: eave })
  // Boards stacked on laths along the back wall so the wind can pass between them.
  for (const y of [1, 3]) p.box(side * (plinth + 1), y, -2, side * (shed - 1), y, -2, B.TimberCourseHalf + 2)
  p.box(side * (plinth + 1), 2, -2, side * (shed - 2), 2, -2, B.CedarBoards)
  for (const z of [0, 1]) p.cell(side * (shed - 1), 1, z, B.SplitFirewood + p.rotation % 2)
  p.cell(side * (shed - half), 1, 0, B.CedarLog)
  p.cell(side * (plinth + 1), 1, 1, B.Bench)
  p.box(side * (plinth + 1), eave, 0, side * (shed - 1), eave, 0, B.CedarLog)
  p.cell(side * (shed - half), eave - 1, 0, B.HangingLantern)
  p.workspot('chop', side * (shed - half), 1, [side * (shed - half), 0], 1)
}
