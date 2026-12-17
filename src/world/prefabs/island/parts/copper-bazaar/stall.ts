import { Block, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { masonryWall } from '../masonry-wall'
import { roof } from '../roof'

export type StallUse = 'draper' | 'glass' | 'lanterns' | 'pottery' | 'scribe' | 'grocer'
interface StallPlan { use: StallUse; brick: number; glass: number; canvas: number; worn: boolean; stock: number }

/** Set out goods in a sheltered shop with a clear entry and a shaded counter. */
export function marketStall(p: PrefabBuilder, { use, brick, glass, canvas, worn, stock }: StallPlan) {
  const wall = { halfSpan: 2, height: 4, stone: brick, plinth: Block.FlemishBrick, cornice: Block.StormCopper }
  p.box(-2, 0, -2, 2, 0, 2, Block.TideMosaic)
  p.box(-2, 1, -2, 2, 4, 2, Block.Air)
  p.place(masonryWall, [0, 1, -2], wall)
  p.box(-1, 2, -2, 1, 3, -2, glass + p.rotation % 2)
  for (const side of [-1, 1]) {
    p.place(masonryWall, [side * 2, 1, 0], wall, 1)
    p.cell(side * 2, 2, 1, Block.CopperWindow + (p.rotation + 1) % 2)
    p.box(side * 2, 1, 2, side * 2, 4, 2, Block.SunstoneBrick)
  }
  p.box(-1, 4, 2, 1, 4, 2, Block.StormCopper)
  p.box(-2, 3, 3, worn ? 1 : 2, 3, 3, canvas)
  p.place(roof, [0, 5, 0], { halfWidth: 2, halfLength: 2, slope: .62,
    surface: worn ? Block.OxidizedCopper : Block.ClayRoofTile, gable: brick })
  p.cell(-1, 1, -1, Block.WoodPaneling)
  p.cell(-1, 2, -1, Block.CopperLantern)
  p.workspot('stock', 0, 0, [0, -1], 1)
  switch (use) {
    case 'draper':
      p.cell(1, 1, -1, canvas)
      p.treasure(0, 1, -1, [{ id: Item.CopperIngot, count: stock }, { id: canvas, count: 4 }])
      break
    case 'glass':
      p.cell(1, 1, -1, Block.FreightCrate)
      p.cell(1, 2, -1, glass + p.rotation % 2)
      p.treasure(0, 1, -1, [{ id: Item.Glass, count: stock }, { id: Block.DelftTile, count: 3 }])
      break
    case 'lanterns':
      p.cell(0, 1, -1, Block.CopperPanel)
      p.cell(0, 2, -1, Block.QuartzLantern)
      p.cell(1, 1, -1, Block.FreightCrate)
      break
    case 'pottery':
      p.cell(0, 1, -1, Block.CeramicJug)
      p.cell(1, 1, -1, Block.ClayPlanter)
      break
    case 'scribe':
      p.cell(0, 1, -1, Block.ChartPlinth)
      p.cell(1, 1, -1, Block.Bookcase)
      break
    case 'grocer':
      p.cell(0, 1, -1, Block.DiningTable)
      p.cell(1, 1, -1, Block.WoodPaneling)
      p.cell(1, 2, -1, Block.WindgrainLoaf)
      break
  }
}
