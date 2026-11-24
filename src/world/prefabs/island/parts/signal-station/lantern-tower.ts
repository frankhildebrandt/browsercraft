import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { storeys } from '../building/storeys'
import { masonryWall } from '../masonry-wall'

type Tower = { floors: number; crown: number; active: boolean; weathered: boolean }

/** Build a windowed lantern room with open corners and a guarded outer walk. */
function lanternRoom(p: PrefabBuilder, { crown, active }: Pick<Tower, 'crown' | 'active'>) {
  p.box(-4, 0, -4, 4, 0, 4, Block.SlateAshlar)
  for (const side of [-1, 1]) {
    for (const end of [-3, 3]) p.box(side * 3, 1, end, side * 3, 4, end, crown)
    p.box(side * 4, 1, -4, side * 4, 1, 4, Block.IronFence)
    p.box(-3, 1, side * 4, 3, 1, side * 4, Block.IronFence)
    p.box(side * 3, 2, -2, side * 3, 3, 2, Block.IronWindow + (p.rotation + 1) % 2)
    for (const x of [-2, 2]) p.box(x, 2, side * 3, x, 3, side * 3, Block.IronWindow + p.rotation % 2)
  }
  p.box(-4, 4, -4, 4, 4, 4, crown)
  p.box(-3, 5, -3, 3, 5, 3, Block.OxidizedCopper)
  p.box(-2, 6, -2, 2, 6, 2, crown)
  p.box(-1, 7, -1, 1, 7, 1, Block.OxidizedCopper)
  p.cell(0, 8, 0, Block.IronFence)
  p.cell(0, 1, 0, Block.BrassPanel)
  p.cell(0, 2, 0, active ? Block.LitCoastLens : Block.CoastLens)
}

/** Build the landmark tower from repeatable storeys and a glazed lantern room. */
export function lanternTower(p: PrefabBuilder, { floors, crown, active, weathered }: Tower) {
  const { stone, trim } = p.palette
  const storey = 4, height = floors * storey
  const wall = { halfSpan: 3, height, stone, plinth: Block.GraniteAshlar, cornice: trim }
  p.box(-4, 0, -3, 4, 0, 3, Block.SlateAshlar)
  p.box(-3, 0, -4, 3, 0, 4, Block.SlateAshlar)
  for (const side of [-1, 1]) {
    p.place(masonryWall, [0, 1, side * 4], wall)
    p.place(masonryWall, [side * 4, 1, 0], wall, 1)
    for (const z of [-3, 3]) p.box(side * 3, 1, z, side * 3, height, z, Block.GraniteAshlar)
    for (let y = storey; y < height; y += storey) {
      p.box(-3, y, side * 4, 3, y, side * 4, trim)
      p.box(side * 4, y, -3, side * 4, y, 3, trim)
      p.box(-1, y + 2, side * 4, -1, y + 3, side * 4, Block.StoneWindow + p.rotation % 2)
      p.cell(side * 4, y + 2, 0, Block.StoneWindow + (p.rotation + 1) % 2)
    }
  }
  if (weathered) for (const x of [-3, 3]) p.box(x, 1, 4, x, 3, 4, Block.MossedAshlar)
  p.box(-1, 1, 4, 1, 2, 4, Block.Air)
  p.box(-1, 3, 4, 1, 3, 4, Block.LimeRib)
  p.place(lanternRoom, [0, height, 0], { crown, active })
  p.place(storeys, [0, 0, 0], { w: 4, l: 4, floors, storey, floor: Block.SlateAshlar,
    stair: Block.SlateAshlarStairs, boards: Block.SlateAshlar, roof: 'Dachgarten' })
  for (let y = 0; y < height; y += storey) {
    p.cell(-2, y + 1, 1, y === 0 ? Block.SurveyStone : y === height - storey ? Block.FreightCrate : Block.Bench)
    p.cell(-2, y + 2, -2, Block.CopperLantern)
    p.cell(-2, y + 1, -2, Block.CopperPanel)
  }
}
