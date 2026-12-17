import { diningSet } from '../toolkit/furniture'
import { Block, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { masonryWall } from '../masonry-wall'
import { roof } from '../roof'

export type InnRoom = 'tea' | 'greenhouse' | 'guest' | 'lounge' | 'supplies'
interface Room { use: InnRoom; glass: number; stone: number; roofTile: number; mossed: boolean; herb: number }

/** Build a covered guest room or a fully glazed growing room off a landing. */
export function terraceRoom(p: PrefabBuilder, { use, glass, stone, roofTile, mossed, herb }: Room) {
  const green = use === 'greenhouse'
  const { beam, wood } = p.palette
  const wall = { halfSpan: 2, height: 4, stone: green ? stone : wood,
    plinth: Block.TideLimestone, cornice: beam }
  p.box(-2, 0, -2, 2, 0, 2, green ? Block.TideMosaic : wood)
  p.box(-2, 1, -2, 2, 4, 2, Block.Air)
  p.place(masonryWall, [0, 1, -2], wall)
  for (const side of [-1, 1]) {
    p.place(masonryWall, [side * 2, 1, 0], wall, 1)
    for (const z of [-2, 2]) p.box(side * 2, 1, z, side * 2, 4, z, beam)
    if (green) p.box(side * 2, 2, -1, side * 2, 3, 1, glass + (p.rotation + 1) % 2)
    else p.cell(side * 2, 2, 0, Block.OakWindow + (p.rotation + 1) % 2)
  }
  p.box(-1, 2, -2, 1, 3, -2, glass + p.rotation % 2)
  p.box(-2, 4, 2, 2, 4, 2, beam)
  p.place(roof, [0, 5, 0], { halfWidth: 2, halfLength: 1, slope: green ? .67 : .87,
    surface: green ? Block.OxidizedCopper : roofTile, gable: beam })
  if (mossed) p.cell(-2, 1, -1, Block.MossedAshlar)
  p.cell(-1, 1, -1, Block.GreenCeramic)
  p.cell(-1, 2, -1, Block.PaperLantern)
  switch (use) {
    case 'tea':
      p.workspot('stock', 0, 0, [0, -1], 1)
      p.cell(1, 1, -1, Block.DiningTable)
      p.cell(1, 2, -1, Block.CeramicJug)
      p.treasure(0, 1, -1, [{ id: Block.CeramicJug, count: 2 }, { id: Block.WindgrainLoaf, count: 2 }, { id: Item.Dewcaps, count: 4 }])
      break
    case 'greenhouse':
      p.cell(1, 1, -1, Block.ClayPlanter)
      p.cell(1, 2, -1, herb)
      p.cell(-1, 1, 1, Block.StonePlanter)
      p.cell(-1, 2, 1, Block.BogFern)
      p.treasure(0, 1, -1, [{ id: Block.BathStone, count: 1 }, { id: herb, count: 3 }, { id: Item.Glass, count: 3 }])
      break
    case 'guest':
      p.bed(-1, 1, 1, 2)
      p.cell(1, 1, -1, Block.FreightCrate)
      break
    case 'lounge':
      p.place(diningSet, [0, 1, -1], { finish: 'wicker' })
      break
    case 'supplies':
      p.cell(0, 1, -1, Block.Bench)
      p.cell(1, 1, -1, Block.FreightCrate)
      break
  }
}
