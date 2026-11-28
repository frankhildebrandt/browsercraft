import { Block, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { masonryWall } from '../masonry-wall'
import { slateGable } from '../slate-gable'
import { glassRoof, houseRoof } from '../toolkit'

export type VillaUse = 'dining' | 'archive' | 'bath' | 'guest' | 'craft' | 'garden'
interface VillaWing { use: VillaUse; stone: number; trim: number; roof: number; glass: number; worn: boolean }

/** Set one decorated villa room behind a wide portico opening. */
export function villaWing(p: PrefabBuilder, { use, stone, trim, roof, glass, worn }: VillaWing) {
  const wall = { halfSpan: 2, height: 4, stone, plinth: Block.TravertineTile, cornice: trim }
  p.box(-2, 0, -2, 2, 0, 2, use === 'bath' ? Block.IvoryTile : Block.MarbleTiles)
  p.box(-2, 1, -2, 2, 4, 2, Block.Air)
  p.place(masonryWall, [0, 1, -2], wall)
  for (const side of [-1, 1]) {
    p.place(masonryWall, [side * 2, 1, 0], wall, 1)
    p.cell(side * 2, 2, 0, glass + (p.rotation + 1) % 2)
    p.box(side * 2, 1, 2, side * 2, 4, 2, Block.GraniteColumn)
  }
  p.box(-1, 2, -2, 1, 3, -2, glass + p.rotation % 2)
  p.box(-1, 4, 2, 1, 4, 2, trim)
  if (use === 'garden') p.place(glassRoof, [0, 5, 0], { halfWidth: 2, halfLength: 2 })
  else if (use === 'bath') p.place(houseRoof, [0, 5, 0], { halfWidth: 1, halfLength: 1, form: 'gable', covering: 'marble' })
  else p.place(slateGable, [0, 0, 0], { width: 2, length: 2, eaves: 5,
    tile: roof, wall: stone, underlay: trim })
  if (worn && use === 'garden') p.box(1, 4, 0, 1, 5, 0, Block.Air)
  if (worn) p.cell(-2, 1, -1, Block.MossedAshlar)
  p.cell(-1, 1, -1, Block.MarbleFrieze)
  p.cell(-1, 2, -1, Block.CopperLantern)
  switch (use) {
    case 'dining':
      p.cell(1, 1, -1, Block.DiningTable)
      p.cell(1, 2, -1, Block.CeramicJug)
      p.treasure(0, 1, -1, [{ id: Block.WindgrainLoaf, count: 2 }, { id: Block.CeramicJug, count: 2 }])
      break
    case 'archive':
      p.cell(1, 1, -1, Block.Bookcase)
      p.treasure(0, 1, -1, [{ id: Block.CoveredMosaic, count: 4 }, { id: Item.Glass, count: 4 }, { id: Block.BlueCeramic, count: 3 }])
      break
    case 'bath':
      p.cell(1, 0, -1, Block.Water)
      p.cell(1, 1, -2, Block.MarbleFrieze)
      break
    case 'guest':
      p.cell(0, 1, -1, Block.UpholsteredBench)
      p.cell(1, 1, -1, Block.CeramicJug)
      break
    case 'craft':
      p.cell(0, 1, -1, Block.Bench)
      p.cell(1, 1, -1, Block.FreightCrate)
      break
    case 'garden':
      p.cell(1, 1, -1, Block.StonePlanter)
      p.cell(1, 2, -1, p.palette.growth)
      p.cell(0, 1, -1, Block.WickerStool)
      break
  }
}
