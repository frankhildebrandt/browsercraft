import { Block as B, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { pane, Side } from '../../drawing/bearings'

/** A bunk, a warm stove and what its last guest forgot, in a room five blocks square and four high. */
export function belongings(p: PrefabBuilder, keepsake: number) {
  p.bed(-2, 1, 0, Side.back)
  p.cell(-2, 1, 1, B.SteamerTrunk)
  p.cell(2, 1, 1, B.LitBoilerFurnace)
  p.cell(2, 1, 0, B.DiningTable)
  p.cell(2, 2, 0, keepsake)
  p.cell(0, 4, 0, B.ElectricLamp)
  p.treasure(0, 1, -2, [{ id: Item.OatCakes, count: 3 }, { id: Item.SloePreserve, count: 1 }, { id: Item.Glass, count: 2 }])
}

/** A signal mast beside the shelter with a tapering cloth pennant, so that it can be found again in drifting rime. */
export function signalMast(p: PrefabBuilder) {
  const x = 5, z = 4
  p.box(x, 0, z, x, 1, z, B.FunnelPlate)
  p.box(x, 2, z, x, 10, z, B.IronFence)
  for (const [i, low] of [7, 7, 8, 8, 9].entries()) p.box(x + 1 + i, low, z, x + 1 + i, 9, z, pane(p, B.OchreCurtain))
  p.cell(x, 11, z, B.SeaBeacon)
}
