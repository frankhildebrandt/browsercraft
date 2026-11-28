import { Block, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import type { IslandPrefab } from '../../island-prefab'
import { mageSpire } from './spires'
import { octagon, observatoryRoof } from '../toolkit/violet-roofs'

/** The observatory and warded vault face the cross avenue from opposite ends of the city. */
export function arcaneWards(p: IslandPrefab, half: number, keep: number) {
  const east = p.appearance('Sternwarte', ['Osten', 'Westen']) === 'Osten' ? 1 : -1
  for (const sign of [-1, 1]) {
    const observatory = sign === east
    const x = sign * Math.floor(half * .68), z = -Math.min(20, keep - 7)
    p.place(violetWard, [x, 0, z], { kind: observatory ? 'observatory' : 'vault' })
  }
}

/** Place a furnished observatory or vault with its own treasure in this local frame. */
export function violetWard(p: PrefabBuilder, { kind }: { kind: 'observatory' | 'vault' }) {
  const observatory = kind === 'observatory'
  const stone = observatory ? Block.Travertine : Block.VioletTuff
  octagon(p, 0, 0, 1, 13, 9, stone)
  octagon(p, 0, 0, 1, 12, 8, Block.Air)
  octagon(p, 0, 0, 13, 14, 10, Block.DockBrass)
  for (const s of [-1, 1]) {
    p.box(s * 9, 4, -2, s * 9, 9, 2, Block.VioletAbbeyWindow + (p.rotation + 1) % 2)
    p.box(s * 5, 5, 0, s * 9, 5, 0, Block.DockBrass)
    p.cell(s * 5, 4, 0, Block.HangingLantern)
    p.box(s * 4, 1, -6, s * 2, 2, -6, observatory ? Block.Bookcase : Block.FreightCrate)
    p.cell(s * 3, 3, -6, observatory ? Block.PotionBottles : Block.CeramicJug)
  }
  p.box(-3, 1, 8, 3, 7, 10, Block.Air)
  p.box(-2, 8, 8, 2, 9, 10, Block.Air)
  if (observatory) {
    p.place(observatoryRoof, [0, 15, 0], { radius: 9, rise: 7 })
    p.cell(0, 1, -3, Block.ChartPlinth)
    p.treasure(3, 1, -3, [{ id: Item.Sunprism, count: 1 }])
  } else {
    for (const s of [-1, 1]) {
      mageSpire(p, s * 7, -3, 13, 3, 18, 11)
      p.box(s * 5, 1, -3, s * 5, 6, 1, Block.IronFence)
    }
    p.cell(0, 4, -7, Block.LeyLight)
    p.treasure(-2, 1, -4, [{ id: Item.SilverIngot, count: 2 }])
  }
}
