import { Block, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { roof } from '../roof'

/** Cover the rigging store or camp table without obstructing the main approach. */
export function cliffShelter(p: PrefabBuilder, { store, canopy }: { store: boolean; canopy: number }) {
  p.box(-2, 0, -2, 2, 0, 2, Block.LarchParquet)
  for (const side of [-2, 2]) {
    for (const z of [-2, 2]) p.box(side, 1, z, side, 3, z, Block.LarchLog)
    p.box(side, 1, -1, side, 1, 1, Block.RidgeRope)
  }
  p.place(roof, [0, 4, 0], { halfWidth: 2, halfLength: 2, slope: .58, surface: canopy, gable: Block.LarchBoards })
  p.cell(-1, 1, -1, Block.FreightCrate)
  p.cell(-1, 2, -1, Block.CopperLantern)
  if (store) {
    p.cell(1, 1, -1, Block.RopeCoil)
    p.treasure(0, 1, -1, [{ id: Block.LarchBoards, count: 5 }, { id: Block.RidgeRope, count: 3 }, { id: Item.IronPick, count: 1 }])
  } else {
    p.cell(0, 1, -1, Block.DiningTable)
    p.cell(0, 2, -1, Block.CeramicJug)
    p.cell(1, 1, 0, Block.WickerStool)
  }
}
