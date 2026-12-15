import { Block as B, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { TOWER } from './shaft'

/** Furnish the two lofts and the drum room above the fire. */
export function lofts(p: PrefabBuilder) {
  callingLoft(p, TOWER.calling + 1)
  tallyLoft(p, TOWER.tallies + 1)
  drumRoom(p, TOWER.drum + 1)
}

function callingLoft(p: PrefabBuilder, y: number) {
  for (const z of [-1, 0, 1]) p.cell(-4, y, z, B.WoodenSeat)
  p.cell(-4, y, 3, B.DiningTable)
  p.cell(-4, y + 1, 3, B.CeramicJug)
  p.cell(-4, y, 4, B.FreightCrate)
  for (const x of [-1, 0, 1]) p.cell(x, y, 4, B.WoodenSeat)
  for (const z of [-1, 0]) p.cell(4, y, z, B.FreightCrate)
  for (const [x, z] of [[-3, -1], [-3, 3], [1, 3], [4, 4], [4, -2]]) p.cell(x, y + 4, z, B.HangingLantern)
  p.workspot('watch', 0, 3, [0, 0], y)
}

/** The woods of the families are kept in the plank screen, to be read from the ladder and from across the shaft. */
function tallyLoft(p: PrefabBuilder, y: number) {
  for (const x of [-1, 1]) p.box(x, y, -1, x, y + 2, -1, B.ScrollCase)
  p.cell(-3, y, 3, B.DiningTable)
  for (const [x, z] of [[-3, -3], [3, -3], [-3, 2], [1, 3]]) p.cell(x, y + 4, z, B.HangingLantern)
}

/**
 * The drum hangs over the open shaft and fills it, which also keeps anyone in the room from stepping into it.
 * Its round body is a cross of hide one block thick around the middle, closed by pale skins at both ends.
 */
function drumRoom(p: PrefabBuilder, y: number) {
  for (const x of [-1, 0, 1]) {
    const hide = x === 0 ? B.RussetHide : B.Rawhide
    p.box(x, y + 1, -1, x, y + 1, 1, hide)
    p.box(x, y, 0, x, y + 2, 0, hide)
  }
  p.box(-2, y + 3, 0, 2, y + 3, 0, B.CedarLog)
  for (const x of [-2, 2]) for (const z of [-2, 2]) p.cell(x, y + 2, z, B.HangingLantern)
  p.treasure(0, y, TOWER.post, [
    { id: Item.CopperIngot, count: 3 }, { id: Item.Firestarter, count: 1 }, { id: Item.CopperAxe, count: 1 },
    { id: p.palette.food.item, count: 6 },
  ])
}
