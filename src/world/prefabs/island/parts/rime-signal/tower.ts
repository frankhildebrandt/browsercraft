import { Block, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { storeys } from '../building/storeys'
import { masonryWall } from '../masonry-wall'
import { slateGable } from '../slate-gable'

interface RimeTower { floors: number; glass: number; old: boolean; iced: boolean }

/** Put a sheltered observation room and a guarded walk above the stair tower. */
function weatherGallery(p: PrefabBuilder, { glass, old, iced }: Omit<RimeTower, 'floors'>) {
  p.box(-5, 0, -5, 5, 0, 5, Block.SlateAshlar)
  for (const side of [-1, 1]) {
    p.box(side * 5, 1, -5, side * 5, 1, 5, Block.IronFence)
    p.box(-4, 1, side * 5, 4, 1, side * 5, Block.IronFence)
    p.box(side * 3, 1, -3, side * 3, 1, 3, Block.RimeveinPillar)
    p.box(side * 3, 2, -2, side * 3, 3, 2, glass + (p.rotation + 1) % 2)
    p.box(-2, 2, side * 3, 2, 3, side * 3, glass + p.rotation % 2)
    for (const z of [-3, 3]) p.box(side * 3, 1, z, side * 3, 4, z, Block.SlateAshlar)
  }
  p.box(-1, 1, 3, 1, 2, 3, Block.Air)
  p.box(-1, 3, 3, 1, 3, 3, Block.RimeveinPillar)
  p.place(slateGable, [0, 0, 0], { width: 3, length: 3, eaves: 5,
    wall: Block.SlateAshlar, underlay: Block.RimeveinPillar, tile: old ? Block.SlateRoof : Block.CopperRoof })
  for (const x of [-3, 3]) {
    p.cell(x, 1, 4, iced ? Block.SnowyGranite : Block.SlateAshlar)
    p.cell(x, 2, 4, Block.QuartzLantern)
  }
  p.cell(0, 7, 0, Block.CobaltVane)
  p.cell(-2, 1, -1, Block.WeatherGlass)
  p.cell(2, 1, -1, Block.ChartPlinth)
  p.cell(2, 2, -1, Block.QuartzLantern)
  p.treasure(-2, 1, -2, [{ id: Block.WeatherGlass, count: 1 }, { id: Item.Crystal, count: 3 }])
}

/** Compose a walk-up weather tower with stable instrument landings at every height. */
export function weatherTower(p: PrefabBuilder, { floors, glass, old, iced }: RimeTower) {
  const height = floors * 4
  const wall = { halfSpan: 3, height, stone: old ? Block.RimeShale : Block.SlateAshlar,
    plinth: Block.GraniteAshlar, cornice: Block.RimeveinPillar }
  p.box(-3, 1, -3, 3, height, 3, Block.Air)
  p.box(-4, 0, -4, 4, 0, 4, Block.GraniteAshlar)
  for (const side of [-1, 1]) {
    p.place(masonryWall, [side * 4, 1, 0], wall, 1)
    p.place(masonryWall, [0, 1, side * 4], wall)
    for (const z of [-3, 3]) p.box(side * 3, 1, z, side * 3, height, z, Block.RimeveinPillar)
    for (let y = 4; y < height; y += 4) {
      p.box(side * 4, y, -3, side * 4, y, 3, Block.RimeveinPillar)
      p.box(-3, y, side * 4, 3, y, side * 4, Block.RimeveinPillar)
      p.box(side * 4, y + 2, 0, side * 4, y + 3, 0, glass + (p.rotation + 1) % 2)
      p.cell(-1, y + 2, side * 4, glass + p.rotation % 2)
    }
  }
  p.box(-1, 1, 4, 1, 2, 4, Block.Air)
  if (iced) for (const side of [-1, 1]) p.box(side * 3, 1, 4, side * 3, 3, 4, Block.SnowyGranite)
  p.place(weatherGallery, [0, height, 0], { glass, old, iced })
  p.place(storeys, [0, 0, 0], { w: 4, l: 4, floors, storey: 4, floor: Block.GraniteAshlar,
    stair: Block.SlateAshlarStairs, boards: Block.SlateAshlar, roof: 'Dachgarten' })
  for (let y = 0; y < height; y += 4) {
    p.cell(-2, y + 1, 1, y === 0 ? Block.FreightCrate : Block.SurveyStone)
    p.cell(-2, y + 1, -2, Block.RimeveinPillar)
    p.cell(-2, y + 2, -2, Block.QuartzLantern)
  }
}
