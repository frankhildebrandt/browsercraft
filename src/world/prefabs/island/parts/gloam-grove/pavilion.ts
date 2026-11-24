import { Block, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { domeRoof } from '../dome-roof'

export type GroveUse = 'seeds' | 'fungi' | 'maps' | 'rest'
interface GroveRoom { use: GroveUse; old: boolean; overgrown: boolean; glow: number }

/** Form a walk-in arbor with woven branches and a fitted clearing below it. */
export function grovePavilion(p: PrefabBuilder, { use, old, overgrown, glow }: GroveRoom) {
  const beam = p.palette.beam
  const eaves = old ? 4 : 3
  p.box(-2, 0, -2, 2, 0, 2, Block.RootLoam)
  p.box(-2, 1, -2, 2, eaves, 2, Block.Air)
  p.box(-1, 0, -2, 1, 0, 2, Block.Moss)
  for (const side of [-1, 1]) {
    for (const z of [-2, 2]) {
      p.box(side * 2, 1, z, side * 2, eaves, z, beam)
      p.cell(side * 3, 1, z, Block.RootWicker)
    }
    p.box(side * 2, 1, -1, side * 2, 1, 1, Block.RootWicker)
    p.box(side * 2, eaves, -2, side * 2, eaves, 2, Block.RootWicker)
    p.cell(side, 2, 2, glow)
  }
  p.box(-1, 1, -2, 1, 2, -2, Block.RootWicker)
  p.box(-2, eaves, 2, 2, eaves, 2, beam)
  p.place(domeRoof, [0, eaves + 1, 0], { radius: 3, rise: old ? 2 : 1,
    surface: overgrown ? Block.WillowLeaves : Block.RootWicker, rib: beam })
  if (overgrown) p.cell(0, eaves + 1, 2, glow)
  p.cell(-1, 1, -1, Block.RootWicker)
  p.cell(-1, 2, -1, glow)
  switch (use) {
    case 'seeds':
      p.treasure(0, 1, -1, [{ id: Block.GroveGuide, count: 1 }, { id: Item.Dewcaps, count: 4 }, { id: glow, count: 3 }])
      p.cell(1, 1, -1, Block.FreightCrate)
      break
    case 'fungi':
      p.treasure(0, 1, -1, [{ id: Item.Glowfigs, count: 3 }, { id: Block.GlowMoss, count: 2 }])
      p.cell(1, 1, -1, Block.StonePlanter)
      p.cell(1, 2, -1, Block.VeilMushroom)
      break
    case 'maps':
      p.cell(0, 1, -1, Block.ChartPlinth)
      p.cell(1, 1, -1, Block.Bookcase)
      break
    case 'rest':
      p.cell(0, 1, -1, Block.WoodenSeat)
      p.cell(1, 1, -1, Block.CeramicJug)
      break
  }
}
