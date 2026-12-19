import { Block as B, Item } from '../../../../block-ids'
import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'

/** Row of the flat stone in front of the rock. */
export const OFFERING = 4

/** A flat stone with a bowl, a small light and what passers-by left behind. */
export function offering(p: IslandPrefab, gift: number) {
  p.box(-1, 0, OFFERING, 1, 0, OFFERING + 1, B.BasaltBricks)
  p.cell(0, 1, OFFERING, B.ResonanceBowl)
  p.cell(1, 1, OFFERING, B.LitCryptLantern)
  p.cell(2, 1, OFFERING + 1, gift)
  p.treasure(-1, 1, OFFERING, [{ id: gift, count: 1 }, { id: B.RedSand, count: 4 }, { id: Item.Crystal, count: 2 }])
}
