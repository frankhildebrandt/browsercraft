import { Block, Item } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import type { PrefabBuilder, PrefabChest } from '../../prefab-builder'
import { masonryWall } from '../masonry-wall'
import { slateGable } from '../slate-gable'
import { abbeyLancets } from './glazing'
import type { AbbeyPlan, ChamberUse } from './plan'

interface Furnishings { use: ChamberUse; reach: number; loot: PrefabChest['loot'] }

function furnishChamber(p: PrefabBuilder, { use, reach, loot }: Furnishings) {
  p.cell(-2, 1, reach - 1, Block.Witchglass)
  switch (use) {
    case 'reliquary':
      p.cell(0, 1, 0, Block.StoneGate + p.rotation % 2)
      p.treasure(0, 1, reach - 1, loot)
      p.cell(2, 1, reach - 1, Block.SilverRelief)
      break
    case 'archive':
      p.box(2, 1, 1, 2, 2, reach - 1, Block.Bookcase)
      p.cell(-2, 1, 1, Block.DiningTable)
      p.treasure(0, 1, reach - 1, loot)
      break
    case 'sacristy':
      p.cell(0, 1, reach - 1, Block.Bench)
      p.cell(2, 1, reach - 1, Block.FreightCrate)
      break
    case 'belfry':
      p.cell(0, 1, reach - 1, Block.ArcadePier)
      p.cell(0, 2, reach - 1, Block.MourningBell)
      break
    case 'vestry':
      p.cell(2, 1, 1, Block.WoodenSeat)
      p.cell(0, 1, reach - 1, Block.CeramicJug)
      break
  }
}

function chamber(p: PrefabBuilder, { reach, use, loot, plan }: Furnishings & { plan: AbbeyPlan }) {
  const stone = Block.CryptMasonry, plinth = Block.ArcadePier, cornice = Block.OssuaryRelief
  const roof = { width: 3, length: Math.floor(reach / 2), eaves: 7, wall: stone }
  p.box(-3, 0, 1, 3, 0, reach, stone)
  for (const x of [-3, 3]) {
    p.box(x, 1, 1, x, 5, reach, stone)
    p.box(x, 6, 1, x, 6, reach, cornice)
    p.post(x, 0, reach, plinth)
  }
  p.place(masonryWall, [0, 1, reach], { halfSpan: 3, height: 6, stone, plinth, cornice })
  p.place(abbeyLancets, [0, 2, reach], { panes: plan.panes, height: 4 })
  p.place(slateGable, [0, 0, Math.ceil(reach / 2)], roof)
  p.box(0, 1, 0, 0, 3, 0, Block.Air)
  p.cell(0, 4, 0, cornice)
  furnishChamber(p, { use, reach, loot })
}

export function abbeyChambers(p: IslandPrefab, plan: AbbeyPlan) {
  for (const { side, z, use } of plan.chambers) {
    const lootCount = 2 + Math.floor(p.roll(218, side, z) * 5)
    const loot = use === 'reliquary' ? [{ id: Item.SilverIngot, count: lootCount }, { id: Item.Crystal, count: 2 }]
      : [{ id: Item.Glass, count: lootCount }, { id: Block.EbonyBoards, count: 4 }]
    p.place(chamber, [side * plan.halfNave, plan.deck, z], { reach: p.width - plan.halfNave, use, loot, plan }, side < 0 ? 1 : 3)
  }
}
