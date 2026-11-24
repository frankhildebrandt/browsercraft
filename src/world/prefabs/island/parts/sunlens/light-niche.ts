import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { abbeyLancets } from '../abbey/glazing'
import { masonryWall } from '../masonry-wall'
import { slateGable } from '../slate-gable'

export type NicheUse = 'polishing' | 'geode' | 'charts' | 'survey'
interface LightNiche { use: NicheUse; glass: number; stone: number; damaged: boolean }

/** Repeat a glazed bay around a display, workbench or natural crystal cluster. */
export function lightNiche(p: PrefabBuilder, { use, glass, stone, damaged }: LightNiche) {
  const wall = { height: 4, stone: Block.VioletTuff, plinth: Block.SunstoneBrick, cornice: Block.CompassMosaic }
  p.box(-2, 0, -2, 2, 0, 2, Block.SunstoneBrick)
  for (const x of [-2, 2]) p.place(masonryWall, [x, 1, 0], { ...wall, halfSpan: 2 }, 1)
  p.place(masonryWall, [0, 1, -2], { ...wall, halfSpan: 2 })
  p.place(abbeyLancets, [0, 2, -2], { panes: [glass, glass, Block.AmberAbbeyWindow], height: 3, damaged })
  p.box(-2, 4, 2, 2, 4, 2, Block.CompassMosaic)
  p.place(slateGable, [0, 0, 0], { width: 2, length: 2, eaves: 5, wall: Block.VioletTuff,
    underlay: Block.SunstoneBrick, tile: Block.CopperRoof })
  p.cell(-1, 1, 1, Block.QuartzLantern)
  switch (use) {
    case 'polishing':
      p.cell(-1, 1, -1, Block.Bench)
      p.cell(1, 1, -1, Block.Sunlens)
      break
    case 'geode':
      p.box(-1, 1, -1, -1, 3, -1, stone)
      p.box(0, 1, -1, 0, 2, -1, Block.Quartz)
      p.cell(1, 1, -1, stone)
      p.cell(1, 2, -1, Block.Sunlens)
      break
    case 'charts':
      p.cell(-1, 1, -1, Block.Bookcase)
      p.cell(1, 1, -1, Block.ChartPlinth)
      break
    case 'survey':
      p.cell(-1, 1, -1, Block.FreightCrate)
      p.cell(1, 1, -1, Block.SurveyStone)
      break
  }
}
