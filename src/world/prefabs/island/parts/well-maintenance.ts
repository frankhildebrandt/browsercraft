import { Block } from '../../../block-ids'
import type { PrefabBuilder, PrefabChest } from '../prefab-builder'

/** Put an entrance and a dry service shelf beside the ladder without opening the wet course. */
export function wellMaintenance(p: PrefabBuilder, { outer, depth, side, loot }: {
  outer: number; depth: number; side: number; loot: PrefabChest['loot']
}) {
  const row = 1 - outer, shelf = 1 - depth
  const { stone } = p.palette
  p.box(side, 0, row, side * outer, 0, row, stone)
  p.box(side, 1, row, side * outer, 2, row, Block.Air)
  p.box(side, 1, row + 1, side * (outer - 1), 1, row + 1, Block.RidgeHandrail)
  p.box(side, shelf, row, side * outer, shelf, row, stone)
  p.box(side, shelf + 1, row, side * outer, shelf + 2, row, Block.Air)
  p.place(serviceAlcove, [side * outer, shelf, row], { loot }, side < 0 ? 1 : 3)
}

/** Store the well keeper's supplies on a covered shelf above the actual water. */
function serviceAlcove(p: PrefabBuilder, { loot }: { loot: PrefabChest['loot'] }) {
  const { stone, trim } = p.palette
  p.box(-2, 0, 1, 2, 4, 3, stone)
  p.box(-1, 1, 1, 1, 3, 2, Block.Air)
  p.box(-1, 0, 1, 1, 0, 2, Block.BasinMosaic)
  p.cell(1, 1, 2, Block.QuartzLantern)
  p.cell(-1, 1, 2, trim)
  p.cell(-1, 2, 2, Block.CeramicJug)
  p.treasure(0, 1, 2, loot)
}
