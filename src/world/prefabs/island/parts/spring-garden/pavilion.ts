import { diningSet } from '../toolkit/furniture'
import { Block, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { masonryWall } from '../masonry-wall'

export type GardenUse = 'seeds' | 'tea' | 'potting' | 'rest'
export type Shade = 'Lamellen' | 'Windtuch' | 'Steingitter'
interface Pavilion { use: GardenUse; roof: Shade; worn: boolean; crop: number }

/** Build a fitted garden room under one of the regional shade roofs. */
export function gardenPavilion(p: PrefabBuilder, { use, roof, worn, crop }: Pavilion) {
  p.box(-2, 0, -2, 2, 0, 2, Block.BasinMosaic)
  for (const x of [-2, 2]) for (const z of [-2, 2]) {
    p.post(x, 0, z, Block.WindAshlar)
    p.box(x, 1, z, x, 3, z, Block.LimeRib)
    p.cell(x, 4, z, Block.WaveCarving)
  }
  const wall = { halfSpan: 1, height: 2, stone: Block.WindAshlar, plinth: Block.WindAshlar, cornice: Block.WaveCarving }
  for (const x of [-2, 2]) p.place(masonryWall, [x, 1, 0], { ...wall, height: use === 'seeds' ? 2 : 1 }, 1)
  p.box(-2, 4, -2, 2, 4, -2, Block.LimeRib)
  p.box(-2, 4, 2, 2, 4, 2, Block.LimeRib)
  if (roof === 'Windtuch') {
    p.box(-2, 4, -1, 2, 4, worn ? 0 : 1, Block.WindCloth)
  } else {
    const beam = roof === 'Lamellen' ? Block.AcaciaBoards : Block.LimeRib
    for (const x of [-2, 0, 2]) p.box(x, 4, -1, x, 4, worn && x === 0 ? 0 : 1, beam)
  }
  p.cell(-1, 1, -1, Block.SaltLantern)
  switch (use) {
    case 'seeds':
      p.cell(1, 1, -1, Block.FreightCrate)
      p.treasure(0, 1, -1, [{ id: Item.ThornPear, count: crop }, { id: Block.SpringLoam, count: 4 },
        { id: Block.SpringValve, count: 1 }])
      break
    case 'tea':
      p.place(diningSet, [0, 1, -1], { finish: 'wicker' })
      break
    case 'potting':
      p.cell(1, 1, -1, Block.ClayPlanter)
      p.cell(1, 2, -1, Block.BogFern)
      p.cell(0, 1, -1, Block.CeramicJug)
      break
    case 'rest':
      p.box(0, 1, -1, 1, 1, -1, Block.Bench)
      break
  }
}
