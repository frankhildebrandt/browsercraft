import { Block, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { masonryWall } from '../masonry-wall'
import { roof } from '../roof'

export type PavilionUse = 'reading' | 'pottery' | 'listen' | 'view'
interface Pavilion { role: PavilionUse; wall: number; glass: number; tile: number; worn: boolean }

/** Cap a furnished lakeside room with a gabled roof and colored side screens. */
export function soundPavilion(p: PrefabBuilder, { role, wall, glass, tile, worn }: Pavilion) {
  const masonry = { halfSpan: 2, height: 3, stone: wall, plinth: Block.BlueSlate, cornice: Block.TideMosaic }
  p.box(-2, 0, -2, 2, 0, 2, Block.VioletTuff)
  p.place(masonryWall, [0, 1, -2], masonry)
  for (const side of [-2, 2]) {
    p.place(masonryWall, [side, 1, 0], masonry, 1)
    p.cell(side, 2, 0, glass + (p.rotation + 1) % 2)
    p.box(side, 1, 2, side, 3, 2, wall)
  }
  p.box(-2, 3, 2, 2, 3, 2, Block.TideMosaic)
  p.cell(0, 3, 2, Block.CarvedKeystone)
  p.place(roof, [0, 4, 0], { halfWidth: 2, halfLength: 2, slope: .7, surface: tile, gable: wall })
  p.cell(-1, 2, -1, Block.PaperLantern)
  if (worn) p.cell(2, 1, 2, Block.MossCobble)
  switch (role) {
    case 'reading':
      p.cell(1, 1, -1, Block.Bookcase)
      p.treasure(0, 1, -1, [{ id: Block.CeramicJug, count: 3 }, { id: Block.PaperLantern, count: 2 }, { id: Item.Crystal, count: 2 }])
      break
    case 'pottery':
      p.cell(0, 1, -1, Block.CeramicJug)
      p.cell(1, 1, -1, Block.CoralCeramic)
      break
    case 'listen':
      p.cell(0, 1, -1, Block.UpholsteredBench)
      p.cell(0, 1, 0, Block.BlueCarpet)
      break
    case 'view':
      p.cell(0, 1, -1, Block.ChartPlinth)
      p.cell(1, 1, -1, Block.TideBlossom)
      break
  }
}
