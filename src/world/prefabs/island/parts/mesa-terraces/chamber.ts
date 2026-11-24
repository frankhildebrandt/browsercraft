import { Block, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { masonryWall } from '../masonry-wall'

export type CliffRoom = 'samples' | 'charts' | 'rest' | 'pottery'
interface Chamber {
  role: CliffRoom
  depth: number
  height: number
  rim: number
  glazing: number
  weathering: number
}

/** Hollow a fitted room into the cliff, with one public entrance from the landing. */
export function cliffChamber(p: PrefabBuilder, { role, depth, height, rim, glazing, weathering }: Chamber) {
  p.box(-2, 0, -depth, 2, 0, 0, Block.SandstoneAshlar)
  p.box(-1, 1, -depth, 1, height, -1, Block.Air)
  p.place(masonryWall, [0, 1, 0], { halfSpan: 2, height: height + 1, stone: rim,
    plinth: Block.SandstoneAshlar, cornice: Block.SandstoneCarving })
  p.box(0, 1, 0, 0, 2, 0, Block.Air)
  for (const side of [-1, 1]) {
    p.cell(side, 2, 0, glazing + p.rotation % 2)
    p.cell(side * 2, 0, 1, Block.SandstoneAshlar)
  }
  p.cell(0, 3, 0, Block.CarvedKeystone)
  p.cell(0, 0, 1, Block.LarchParquet)
  if (weathering > .46) p.cell(-2, 2, 0, Block.Ruststone)
  p.cell(-1, 2, -depth, Block.CopperLantern)
  switch (role) {
    case 'samples':
      p.treasure(0, 1, -depth, [{ id: Item.CopperIngot, count: 3 }, { id: Block.FossilImprint, count: 2 },
        { id: glazing, count: 2 }])
      p.cell(1, 1, -depth, Block.FossilImprint)
      break
    case 'charts':
      p.cell(0, 1, -depth, Block.ChartPlinth)
      p.cell(1, 1, -depth, Block.Bookcase)
      break
    case 'rest':
      p.cell(0, 1, -depth, Block.UpholsteredBench)
      p.cell(0, 1, -1, Block.RedCarpet)
      break
    case 'pottery':
      p.cell(0, 1, -depth, Block.CeramicJug)
      p.cell(1, 1, -depth, Block.WickerStool)
      break
  }
}
