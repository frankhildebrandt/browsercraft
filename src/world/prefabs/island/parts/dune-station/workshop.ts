import { Block, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { masonryWall } from '../masonry-wall'
import { roof } from '../roof'

export type DuneWorkshopRole = 'loom' | 'dye' | 'repair' | 'rest'
interface Workshop {
  role: DuneWorkshopRole
  wall: number
  trim: number
  roofTile: number
  fabric: number
  awning: number
  window: number
  worn: boolean
}

/** Furnish a walk-in workshop and open its gabled front onto the courtyard. */
export function dyeWorkshop(p: PrefabBuilder, { role, wall, trim, roofTile, fabric, awning, window, worn }: Workshop) {
  const masonry = { halfSpan: 2, height: 3, stone: wall, plinth: trim, cornice: Block.LimeRib }
  p.box(-2, 0, -2, 2, 0, 2, Block.OchreTile)
  p.place(masonryWall, [0, 1, -2], masonry)
  p.place(masonryWall, [0, 1, 2], masonry)
  p.box(0, 1, 2, 0, 2, 2, Block.Air)
  p.cell(0, 3, 2, Block.CarvedKeystone)
  for (const side of [-2, 2]) {
    p.place(masonryWall, [side, 1, 0], masonry, 1)
    p.cell(side, 2, 0, window + (p.rotation + 1) % 2)
  }
  p.place(roof, [0, 4, 0], { halfWidth: 2, halfLength: 2, slope: .64, surface: roofTile, gable: wall })
  for (const side of [-2, 2]) p.box(side, 1, 3, side, 3, 3, Block.AcaciaLog)
  p.box(-2, 3, 3, 2, 3, 4, awning)
  p.cell(-1, 2, -1, Block.PaperLantern)
  p.cell(1, 2, -1, fabric)
  if (worn) p.cell(-2, 1, 2, Block.Gypsum)
  switch (role) {
    case 'loom':
      p.cell(-1, 1, -1, Block.WickerBlock)
      p.cell(1, 1, -1, Block.WoodenSeat)
      p.treasure(0, 1, -1, [{ id: fabric, count: 5 }, { id: Item.Rod, count: 4 }, { id: Block.WindCloth, count: 2 }])
      break
    case 'dye':
      p.cell(-1, 1, -1, Block.CeramicJug)
      p.cell(0, 1, -1, Block.CoralCeramic)
      p.cell(1, 1, 0, Block.BlueCeramic)
      break
    case 'repair':
      p.cell(0, 1, -1, Block.Bench)
      p.cell(1, 1, -1, Block.RopeCoil)
      break
    case 'rest':
      p.cell(0, 1, -1, Block.UpholsteredBench)
      p.cell(1, 1, -1, Block.CeramicJug)
      p.cell(0, 1, 0, Block.MossCarpet)
      break
  }
}
