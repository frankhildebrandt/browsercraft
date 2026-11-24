import { Block, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { masonryWall } from '../masonry-wall'
import { slateGable } from '../slate-gable'

export type RimeUse = 'stores' | 'watch' | 'rest' | 'samples'

/** Fit a low shelter with a sheltered front, instrument storage and a steep snow roof. */
export function rimeQuarters(p: PrefabBuilder, { use, old, iced }: { use: RimeUse; old: boolean; iced: boolean }) {
  const wall = { halfSpan: 2, height: 4, stone: old ? Block.RimeShale : Block.SlateAshlar,
    plinth: Block.GraniteAshlar, cornice: Block.RimeveinPillar }
  p.box(-2, 0, -2, 2, 0, 2, p.palette.wood)
  p.box(-2, 1, -2, 2, 4, 2, Block.Air)
  p.place(masonryWall, [0, 1, -2], wall)
  for (const side of [-1, 1]) {
    p.place(masonryWall, [side * 2, 1, 0], wall, 1)
    p.cell(side * 2, 2, 0, Block.StoneWindow + (p.rotation + 1) % 2)
    p.box(side * 2, 1, 2, side * 2, 4, 2, Block.RimeveinPillar)
    if (iced) p.cell(side * 2, 1, 1, Block.SnowyGranite)
  }
  p.place(slateGable, [0, 0, 0], { width: 2, length: 2, eaves: 5,
    wall: wall.stone, underlay: Block.RimeveinPillar, tile: old ? Block.SlateRoof : Block.CopperRoof })
  p.cell(-1, 1, -1, Block.RimeveinPillar)
  p.cell(-1, 2, -1, Block.QuartzLantern)
  switch (use) {
    case 'stores':
      p.cell(1, 1, -1, Block.FreightCrate)
      p.treasure(0, 1, -1, [{ id: Block.QuartzLantern, count: 2 }, { id: Block.RimeveinPillar, count: 4 }, { id: Item.FrostSloes, count: 3 }])
      break
    case 'watch':
      p.cell(0, 1, -1, Block.ChartPlinth)
      p.cell(1, 1, -1, Block.Bookcase)
      break
    case 'rest':
      p.cell(0, 1, -1, Block.UpholsteredBench)
      p.cell(1, 1, -1, Block.Furnace)
      break
    case 'samples':
      p.cell(0, 1, -1, Block.SurveyStone)
      p.cell(1, 1, -1, Block.FreightCrate)
      break
  }
}
