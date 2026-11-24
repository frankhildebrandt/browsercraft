import { Block, Item, WOOD_ID_STRIDE } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { storeys } from '../building/storeys'
import { masonryWall } from '../masonry-wall'
import { roof } from '../roof'

interface MillPlan {
  floors: number
  height: number
  blade: number
  span: number
  timberCap: boolean
  diagonal: boolean
  worn: boolean
}

/** Set four offset cloth panels around a timber rotor with a visible balance shaft. */
function rotor(p: PrefabBuilder, { blade, span, diagonal, worn }: MillPlan) {
  const tip = span - Number(worn)
  for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    for (let i = 1; i <= span; i++) {
      const offset = diagonal ? Math.floor(i * .6) : 0
      const x = i * dx - offset * dy, y = i * dy + offset * dx
      p.cell(x, y, 0, p.palette.beam)
      if (diagonal && offset > Math.floor((i - 1) * .6)) p.cell(x + dy, y - dx, 0, p.palette.beam)
      if (i >= 2 && i <= tip) p.cell(x + dy, y - dx, 0, blade)
      if (i >= 4 && i <= tip) p.cell(x + 2 * dy, y - 2 * dx, 0, blade)
    }
  }
  p.box(0, 0, -2, 0, 0, 0, p.palette.beam)
  p.cell(0, 0, 1, Block.BronzeMedallion)
}

/** Build a working grain mill on a raised plinth with repeatable walk-up storeys. */
export function grainMill(p: PrefabBuilder, plan: MillPlan) {
  const { floors, height, timberCap, worn } = plan
  const { wood, beam } = p.palette
  const wall = { halfSpan: 3, height, stone: timberCap ? Block.LimestoneAshlar : Block.HoneyClinker,
    plinth: Block.CutStone, cornice: Block.WoodPaneling }
  p.box(-3, 1, -3, 3, height + 1, 3, Block.Air)
  p.box(-4, 0, -4, 4, 0, 4, Block.CutStone)
  for (const side of [-1, 1]) {
    p.place(masonryWall, [0, 1, side * 4], wall)
    p.place(masonryWall, [side * 4, 1, 0], wall, 1)
    for (const z of [-3, 3]) p.box(side * 3, 1, z, side * 3, height, z, beam)
    for (let y = 4; y < height; y += 4) {
      p.box(-3, y, side * 4, 3, y, side * 4, beam)
      p.box(side * 4, y, -3, side * 4, y, 3, beam)
      p.box(side * 4, y + 2, 0, side * 4, y + 3, 0, Block.StoneWindow + (p.rotation + 1) % 2)
      p.cell(-1, y + 2, side * 4, Block.AmberAbbeyWindow + p.rotation % 2)
    }
  }
  if (worn) for (const x of [-3, 3]) p.box(x, 1, 4, x, 2, 4, Block.MossedAshlar)
  p.box(-1, 1, 4, 1, 2, 4, Block.Air)
  p.box(-1, 3, 4, 1, 3, 4, beam)
  p.box(-4, height, -4, 4, height, 4, wood)
  p.place(roof, [0, height + 1, 0], { halfWidth: 4, halfLength: 4, slope: timberCap ? .78 : .62,
    surface: timberCap ? wood : Block.SlateAshlar, gable: beam })
  p.place(storeys, [0, 0, 0], { w: 4, l: 4, floors, storey: 4, floor: wood,
    stair: Block.OakStairs + Math.floor(wood / WOOD_ID_STRIDE) * WOOD_ID_STRIDE, boards: wood, roof: 'Satteldach' })
  p.cell(-2, 1, 2, Block.HayBale)
  p.cell(-2, 1, -2, Block.FreightCrate)
  p.box(-3, 4, -2, -2, 4, 0, Block.CutStone)
  p.cell(-3, 5, 0, Block.FreightCrate)
  p.box(-3, 6, -1, -3, 7, -1, beam)
  p.cell(-3, 5, -1, Block.WickerBlock)
  p.cell(-3, 5, -2, Block.HayBale)
  p.cell(-2, 5, -1, Block.Millstone)
  p.cell(-2, 5, -3, Block.WoodPaneling)
  p.cell(-2, 6, -3, Block.CopperLantern)

  const gallery = height - 4
  p.box(-5, gallery, 4, 5, gallery, 5, wood)
  p.box(-5, gallery + 1, 5, 5, gallery + 1, 5, Block.OakFence)
  for (const x of [-5, 5]) p.cell(x, gallery + 1, 4, Block.OakFence)
  p.box(0, gallery + 1, 4, 0, gallery + 2, 4, Block.Air)
  p.place(rotor, [0, height + 1, 6], plan)
  p.treasure(-2, gallery + 1, -2, [{ id: Item.WindgrainFlour, count: floors }, { id: Block.WindgrainLoaf, count: 1 }])
}
