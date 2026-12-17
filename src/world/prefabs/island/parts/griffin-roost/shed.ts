import { Block as B, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { stoneApproach } from '../entrance-steps'
import { houseRoof } from '../toolkit'
import { ROOST, type Masonry } from './tower'

export const FORECOURT = { west: -12, east: 3, front: 8 } as const

/**
 * The keeper's feed shed against the west flank and a paved forecourt joining it to the tower door.
 * Steps lead from the forecourt down to the public approach.
 */
export function keeperYard(p: PrefabBuilder, masonry: Masonry) {
  const { west, east, front } = FORECOURT
  for (let x = west; x <= east; x++) for (let z = 4; z <= front; z++) {
    if (x * x + z * z > ROOST.crown) p.post(x, 0, z, masonry.footing)
  }
  feedShed(p)
  stoneApproach(p, front + 1, { footing: masonry.footing })
}

function feedShed(p: PrefabBuilder) {
  const [x0, x1, z0, z1] = [-12, -8, -3, 3]
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) p.post(x, 0, z, B.CutStone)
  p.box(x0, 1, z0, x1, 3, z1, p.palette.wood)
  for (const [x, z] of [[x0, z0], [x0, z1], [x1, z0], [x1, z1]]) p.box(x, 1, z, x, 3, z, p.palette.beam)
  p.box(x0 + 1, 1, z0 + 1, x1 - 1, 3, z1 - 1, B.Air)
  p.box(-10, 1, z1, -10, 2, z1, B.Air)
  p.cell(x0, 2, 0, B.OakWindow + (p.rotation + 1) % 2)
  p.place(houseRoof, [-10, 4, 0], { halfWidth: 2, halfLength: 3, covering: 'cedar', form: 'shed', slope: .5 })
  p.box(x0 + 1, 1, z0 + 1, x0 + 1, 2, z0 + 1, B.HayBale)
  p.cell(x0 + 1, 1, z0 + 2, B.HayBale)
  p.cell(x1 - 1, 1, z0 + 1, B.FreightCrate)
  p.cell(x1 - 1, 1, 1, B.DiningTable)
  p.cell(x1 - 1, 2, 1, B.ScrollCase)
  p.cell(x1 - 1, 1, 0, B.WoodenSeat)
  p.box(x0, 4, 0, x1, 4, 0, p.palette.beam)
  p.cell(-10, 3, 0, B.HangingLantern)
  p.treasure(x0 + 1, 1, z1 - 1, [{ id: Item.HarborOats, count: 6 }, { id: Item.SilverIngot, count: 2 }])
  p.workspot('stock', -10, -1, [-11, -2], 1)
  p.cell(-8, 1, z1 + 1, B.FreightCrate)
}
