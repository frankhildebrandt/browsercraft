import { Block, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { masonryWall } from '../masonry-wall'
import { roof } from '../roof'

export type ExhibitUse = 'charts' | 'minerals' | 'instruments' | 'rest'

interface Exhibit {
  use: ExhibitUse
  wall: number
  trim: number
  pane: number
  roof: number
  weathered: boolean
}

/** Open a furnished exhibition room toward the observatory's central path. */
export function observatoryExhibit(p: PrefabBuilder, { use, wall, trim, pane, roof: tile, weathered }: Exhibit) {
  const panel = { halfSpan: 2, height: 3, stone: wall, plinth: Block.BlueSlate, cornice: trim }
  p.box(-2, 0, -2, 2, 0, 2, Block.SlateAshlar)
  p.place(masonryWall, [0, 1, -2], panel)
  p.place(masonryWall, [0, 1, 2], panel)
  p.box(0, 1, 2, 0, 2, 2, Block.Air)
  p.cell(0, 3, 2, Block.CarvedKeystone)
  for (const side of [-2, 2]) {
    p.place(masonryWall, [side, 1, 0], panel, 1)
    p.cell(side, 2, 0, pane + (p.rotation + 1) % 2)
  }
  p.place(roof, [0, 4, 0], { halfWidth: 2, halfLength: 2, slope: .7, surface: tile, gable: trim })
  p.cell(-1, 2, -1, Block.QuartzLantern)
  if (weathered) p.cell(-2, 2, 1, Block.MossCobble)
  switch (use) {
    case 'charts':
      p.cell(1, 1, -1, Block.Bookcase)
      p.cell(-1, 1, 0, Block.ChartPlinth)
      p.treasure(0, 1, -1, [{ id: Block.TelescopeTube, count: 2 }, { id: Item.Glass, count: 3 }, { id: Block.DelftTile, count: 2 }])
      break
    case 'minerals':
      p.cell(1, 1, -1, Block.FossilImprint)
      p.cell(0, 1, -1, Block.Amethyst)
      p.cell(-1, 1, -1, Block.Quartz)
      break
    case 'instruments':
      p.cell(0, 1, -1, Block.WeatherGlass)
      p.cell(1, 1, -1, Block.TelescopeTube + p.rotation % 2)
      break
    case 'rest':
      p.cell(0, 1, -1, Block.UpholsteredBench)
      p.cell(1, 1, -1, Block.CeramicJug)
      p.cell(0, 1, 1, Block.BlueCarpet)
      break
  }
}
