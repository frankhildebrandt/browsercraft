import { Block, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { abbeyLancets } from '../abbey/glazing'
import { masonryWall } from '../masonry-wall'

export type PearlBayUse = 'store' | 'oysters' | 'calibration' | 'marker'
interface PearlBay { use: PearlBayUse; glazed: number; worn: boolean; count: number }

/** Provide a flooded, glazed chamber with the entrance facing the public basin. */
export function pearlBay(p: PrefabBuilder, { use, glazed, worn, count }: PearlBay) {
  const wall = { halfSpan: 2, height: 3, stone: Block.TideLimestone, plinth: Block.TideLimestone, cornice: Block.ShellRelief }
  p.box(-2, 0, -2, 2, 0, 2, Block.TideMosaic)
  p.box(-1, 1, -1, 1, 3, 1, Block.Water)
  p.place(masonryWall, [0, 1, -2], wall)
  for (const x of [-2, 2]) p.place(masonryWall, [x, 1, 0], wall, 1)
  p.place(abbeyLancets, [0, 1, -2], { height: 3, panes: [glazed, glazed, Block.TealAbbeyWindow] })
  p.place(masonryWall, [0, 1, 2], wall)
  p.box(0, 1, 2, 0, 2, 2, Block.Water)
  p.box(-2, 4, -2, 2, 4, 2, Block.TideLimestone)
  if (worn && use !== 'store') p.box(-1, 4, -1, 0, 4, 0, Block.Water)
  p.cell(-1, 1, 1, Block.Lanternweed)
  switch (use) {
    case 'store':
      p.cell(0, 1, 2, Block.StoneGate + p.rotation % 2)
      p.treasure(0, 1, -1, [{ id: Item.BrinePearl, count }, { id: Block.PearlClam, count: 1 }, { id: Block.TideMosaic, count: 2 }])
      p.cell(1, 1, -1, Block.CeramicJug)
      break
    case 'oysters':
      p.cell(-1, 1, -1, Block.TideBlossom)
      p.cell(1, 1, -1, Block.PearlClam)
      break
    case 'calibration':
      p.cell(-1, 1, -1, Block.ChartPlinth)
      p.cell(1, 1, -1, Block.SurveyStone)
      break
    case 'marker':
      p.cell(0, 1, -1, Block.PearlShell)
      p.cell(1, 1, -1, Block.LitTidePrism)
      break
  }
}
