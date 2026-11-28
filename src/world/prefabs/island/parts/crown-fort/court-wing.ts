import { Block, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { masonryWall } from '../masonry-wall'
import { slateGable } from '../slate-gable'
import { citadelRoof } from '../toolkit'

export type CourtUse = 'treasury' | 'stores' | 'charts' | 'kitchen' | 'mess' | 'smithy'
interface CourtWing { use: CourtUse; tile: number; weathered: boolean; count: number }

/** Turn a repeatable courtyard bay into a distinct, furnished room. */
export function courtWing(p: PrefabBuilder, { use, tile, weathered, count }: CourtWing) {
  const wall = { height: 4, stone: Block.CrownAshlar, plinth: weathered ? Block.MossedAshlar : Block.CrownAshlar,
    cornice: Block.BrambleRelief }
  p.box(-3, 0, -2, 3, 0, 2, Block.CrownPaving)
  for (const z of [-2, 2]) p.place(masonryWall, [0, 1, z], { ...wall, halfSpan: 3 })
  for (const x of [-3, 3]) p.place(masonryWall, [x, 1, 0], { ...wall, halfSpan: 1 }, 1)
  p.box(0, 1, 2, 0, 3, 2, Block.Air)
  if (use === 'treasury') p.place(citadelRoof, [0, 5, 0], { halfWidth: 2, halfLength: 1 })
  else p.place(slateGable, [0, 0, 0], { width: 3, length: 2, eaves: 5, wall: Block.CrownAshlar,
    underlay: Block.CrownAshlar, tile })
  p.cell(-2, 1, 1, Block.WardLantern)
  if (use !== 'treasury') for (const x of [-2, 2]) p.cell(x, 2, -2, Block.PilgrimWindow + p.rotation % 2)
  switch (use) {
    case 'treasury':
      p.cell(0, 1, 2, Block.BrambleSeal)
      p.cell(0, 3, 2, Block.BrambleRelief)
      p.cell(2, 1, -1, Block.ThronePlinth)
      p.treasure(0, 1, -1, [{ id: Item.GoldIngot, count }, { id: Block.BrambleSeal, count: 1 }])
      break
    case 'stores':
      p.cell(0, 1, 2, Block.StoneGate + p.rotation % 2)
      p.box(-2, 1, -1, -2, 2, -1, Block.FreightCrate)
      p.cell(2, 1, -1, Block.CeramicJug)
      p.treasure(0, 1, -1, [{ id: Item.GreyBarley, count: count + 2 }, { id: Item.IronIngot, count }])
      break
    case 'charts':
      p.box(-2, 1, -1, -2, 2, -1, Block.Bookcase)
      p.cell(0, 0, 0, Block.CompassMosaic)
      p.cell(2, 1, -1, Block.SurveyStone)
      break
    case 'kitchen':
      p.cell(-2, 1, -1, Block.Furnace)
      p.cell(2, 1, -1, Block.Bench)
      p.cell(2, 2, -1, Block.CeramicJug)
      break
    case 'mess':
      p.cell(0, 1, -1, Block.DiningTable)
      for (const x of [-1, 1]) p.cell(x, 1, -1, Block.WickerStool)
      break
    case 'smithy':
      p.cell(-2, 1, -1, Block.Bench)
      p.cell(2, 1, -1, Block.Furnace)
      p.cell(2, 1, 0, Block.IronCasement)
      break
  }
}
