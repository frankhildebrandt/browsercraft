import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { houseRoof } from '../toolkit/roofs'

/** Extend the dye bench into its own gabled bay, opening back into the workroom. */
export function dyeBay(p: PrefabBuilder) {
  for (let x = -2; x <= 2; x++) for (let z = 1; z <= 3; z++) p.post(x, 0, z, Block.LarchBoards)
  p.box(-1, 1, 0, 1, 3, 0, Block.Air)
  for (const x of [-2, 2]) {
    p.box(x, 1, 1, x, 3, 3, Block.TarredTimber)
    p.cell(x, 2, 2, Block.BirchWindow + (p.rotation + 1) % 2)
  }
  p.box(-1, 1, 3, 1, 1, 3, Block.PaintedCedar)
  p.box(-1, 2, 3, 1, 3, 3, Block.BirchWindow + p.rotation % 2)
  p.box(-1, 1, 2, 1, 1, 2, Block.DiningTable)
  p.cell(-1, 2, 2, Block.CeramicJug)
  p.cell(1, 2, 2, Block.PotionBottles)
  p.place(houseRoof, [0, 4, 2], { halfWidth: 2, halfLength: 1, covering: 'patina', form: 'gable' })
}
