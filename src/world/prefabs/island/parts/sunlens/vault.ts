import { Block, Item } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import { masonryWall } from '../masonry-wall'

/** Close the rear chamber with a light lock two blocks directly above its seal. */
export function sunlensVault(p: IslandPrefab, stone: number) {
  const { length: l } = p
  const passage = -l + 4
  const wall = { stone: Block.VioletTuff, height: 5, plinth: Block.SunstoneBrick, cornice: Block.CompassMosaic }
  p.box(-2, 1, -l + 1, 2, 4, passage - 1, Block.Air)
  for (const z of [-l, passage]) p.place(masonryWall, [0, 1, z], { ...wall, halfSpan: 3 })
  for (const x of [-3, 3]) {
    p.box(x, 1, -l + 1, x, 5, passage - 1, Block.VioletTuff)
    p.box(x - Math.sign(x), 1, -l + 1, x - Math.sign(x), 3, -l + 1, stone)
    p.cell(x - Math.sign(x), 1, -l + 2, Block.QuartzLantern)
  }
  p.box(-3, 5, -l, 3, 5, passage, Block.SunstoneBrick)
  p.cell(0, 1, passage, Block.SunstoneBrick)
  p.cell(0, 2, passage, Block.Air)
  p.cell(0, 3, passage, Block.SolarLock)
  p.cell(0, 4, passage, Block.CompassMosaic)
  p.treasure(0, 1, -l + 1, [{ id: Item.Sunprism, count: 2 + Math.floor(p.roll(393) * 4) },
    { id: Item.Crystal, count: 3 }, { id: Block.SolarLock, count: 1 }])
}
