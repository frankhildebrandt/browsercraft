import { Block, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { masonryWall } from '../masonry-wall'
import { roof } from '../roof'

export type SaltShedUse = 'store' | 'filters' | 'weigh' | 'rest'

/** Cover a fitted salt workroom using the same wall and roof construction as the court. */
export function saltShed(p: PrefabBuilder, { use, rim, tile, worn }: { use: SaltShedUse; rim: number; tile: number; worn: boolean }) {
  const wall = { halfSpan: 2, height: 3, stone: rim, plinth: Block.TravertineTile, cornice: Block.LimeRib }
  p.box(-2, 0, -2, 2, 0, 2, Block.IvoryTile)
  p.box(-2, 1, -2, 2, 3, 2, Block.Air)
  p.place(masonryWall, [0, 1, -2], wall)
  for (const side of [-1, 1]) {
    p.place(masonryWall, [side * 2, 1, 0], wall, 1)
    p.cell(side * 2, 2, 0, Block.CopperBasaltWindow + (p.rotation + 1) % 2)
    p.box(side * 2, 1, 2, side * 2, 3, 2, Block.LimeRib)
  }
  p.place(roof, [0, 4, 0], { halfWidth: 2, halfLength: 2, slope: .64, surface: tile, gable: rim })
  if (worn) p.cell(-2, 1, 1, Block.SaltCrust)
  p.cell(-1, 1, -1, Block.TravertineTile)
  p.cell(-1, 2, -1, Block.SaltLantern)
  switch (use) {
    case 'store':
      p.cell(1, 1, -1, Block.FreightCrate)
      p.treasure(0, 1, -1, [{ id: Block.SaltCrust, count: 6 }, { id: Block.IvoryTile, count: 3 }])
      break
    case 'filters':
      p.cell(1, 1, -1, Block.CeramicJug)
      p.treasure(0, 1, -1, [{ id: Block.SalternValve, count: 1 }, { id: Item.Glass, count: 3 }, { id: Block.CopperFence, count: 2 }])
      break
    case 'weigh':
      p.cell(0, 1, -1, Block.MarketScale)
      p.cell(1, 1, -1, Block.WickerBlock)
      break
    case 'rest':
      p.cell(0, 1, -1, Block.UpholsteredBench)
      p.cell(1, 1, -1, Block.CeramicJug)
      break
  }
}
