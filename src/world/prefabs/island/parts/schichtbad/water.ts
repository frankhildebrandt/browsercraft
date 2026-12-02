import { Block as B, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** A shallow bathing shelf, towel bench and narrow rill sit under the low roof. */
export function bathingRoom(p: PrefabBuilder, side: number) {
  const edge = side === 1 ? 9 : 11
  p.box(side * 5, -2, -5, side * edge, 0, 2, B.BathQuartzite)
  p.box(side * 6, -1, -4, side * (edge - 1), 0, 1, B.Water)
  p.box(side * 6, -1, -4, side * 6, -1, 1, B.JadeInlay)
  p.box(side * 5, 0, -4, side * 5, 0, 1, B.MarbleHalf)
  p.cell(side * 6, 0, 1, B.Air)
  p.box(side * 5, 1, 2, side * (edge - 1), 1, 2, B.BirchHalf)
  p.cell(side * 6, 1, 2, B.BirchParquet)
  p.cell(side * 6, 2, 2, B.FoldedBathLinen)
  p.cell(side * (edge - 1), 1, -5, B.BathStone)
  p.cell(side * (edge - 1), 1, 2, B.CopperLantern)
}

/** The drinking spring emerges from a lit slit into a stone lip below the visitor's feet. */
export function sourceNiche(p: PrefabBuilder) {
  p.box(-3, -2, -12, 3, 0, -11, B.BathQuartzite)
  p.box(-2, -1, -12, 2, 0, -11, B.Water)
  p.box(-3, 1, -12, 3, 2, -12, B.BathQuartzite)
  p.cell(0, 1, -12, B.BronzeMedallion)
  p.cell(0, 2, -12, B.SteamingBathStone)
  p.box(-2, 0, -12, 2, 0, -12, B.JadeInlay)
  p.cell(0, 0, -12, B.Water)
  for (const x of [-2, 2]) p.cell(x, 1, -10, B.MarbleHalf)
  p.cell(-2, 2, -12, B.SaltLantern)
  p.cell(2, 2, -12, B.SaltLantern)
  p.treasure(3, 1, -9, [{ id: B.CeramicJug, count: 1 }, { id: Item.Opal, count: 1 }])
}
