import { Block, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { masonryWall } from '../masonry-wall'
import { roof } from '../roof'

export type Glasswork = 'raw' | 'cooling' | 'frames' | 'archives'

/** Fit a connected side workshop for one stage of glass production. */
export function glassWorkshop(p: PrefabBuilder, { use, glass, finish, worn, batch }: {
  use: Glasswork; glass: number; finish: number; worn: boolean; batch: number
}) {
  const wall = { halfSpan: 2, height: 4, stone: finish, plinth: Block.BasaltBricks, cornice: Block.SlagBrick }
  p.box(-2, 0, -2, 2, 0, 2, Block.CutStone)
  p.box(-2, 1, -2, 2, 4, 2, Block.Air)
  for (const side of [-1, 1]) {
    p.place(masonryWall, [0, 1, side * 2], wall)
    p.place(masonryWall, [side * 2, 1, 0], wall, 1)
    p.box(side * 2, 2, -1, side * 2, 3, 1, glass + (p.rotation + 1) % 2)
  }
  p.box(-1, 1, 2, 1, 2, 2, Block.Air)
  p.box(-1, 2, -2, 1, 3, -2, glass + p.rotation % 2)
  p.place(roof, [0, 5, 0], { halfWidth: 2, halfLength: 2, slope: .68,
    surface: worn ? Block.SlagBrick : Block.BasaltBricks, gable: finish })
  if (worn) p.cell(-2, 1, -1, Block.TuffBricks)
  p.cell(-1, 1, -1, Block.CopperPanel)
  p.cell(-1, 2, -1, Block.CopperLantern)
  switch (use) {
    case 'raw':
      p.cell(1, 1, -1, Block.FreightCrate)
      p.treasure(0, 1, -1, [{ id: Block.WhiteSand, count: batch }, { id: Item.Glass, count: 3 }])
      break
    case 'cooling':
      p.cell(1, 1, -1, Block.CutStone)
      p.cell(1, 2, -1, glass + p.rotation % 2)
      p.treasure(0, 1, -1, [{ id: glass, count: batch }, { id: Block.GlassworksFlue, count: 1 }])
      break
    case 'frames':
      p.cell(0, 1, -1, Block.Bench)
      p.cell(1, 1, -1, Block.CopperGrille)
      break
    case 'archives':
      p.cell(0, 1, -1, Block.Bookcase)
      p.cell(1, 1, -1, Block.SurveyStone)
      break
  }
}
