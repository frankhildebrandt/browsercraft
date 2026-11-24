import { Block, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

interface SurveyAdit { length: number; branch: -1 | 1; count: number }

/** Build a shored survey tunnel with a gate, side alcove and stocked sample chest. */
export function surveyAdit(p: PrefabBuilder, { length, branch, count }: SurveyAdit) {
  const end = -length - 1
  p.box(-2, -1, end, 2, 4, 1, Block.ScarRock)
  p.box(-1, 0, end + 1, 1, 3, 2, Block.Air)
  p.box(-1, -1, end + 1, 1, -1, 1, Block.SlagBrick)
  p.box(-2, 0, 0, -1, 2, 0, Block.BasaltColumn)
  p.box(1, 0, 0, 2, 2, 0, Block.BasaltColumn)
  p.box(-2, 3, 0, 2, 3, 0, Block.ScorchedKeystone)
  p.cell(0, 0, 0, Block.StoneGate + p.rotation % 2)
  for (const z of [-2, end + 1]) {
    p.box(-1, 3, z, 1, 3, z, Block.SlagBrick)
    p.cell(1, 2, z, Block.SulfurGlass)
  }

  p.box(branch * 2, -1, -length, branch * 4, 3, -length + 2, Block.ScarRock)
  p.box(branch * 2, 0, -length, branch * 3, 2, -length + 1, Block.Air)
  p.cell(branch * 3, 1, -length + 1, Block.FossilImprint)
  p.treasure(0, 0, end + 1, [{ id: Block.Sulfur, count }, { id: Item.Crystal, count: 2 }, { id: Block.FossilImprint, count: 1 }])
}
