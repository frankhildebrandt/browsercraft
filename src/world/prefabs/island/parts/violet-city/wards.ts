import { Block, Item } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import { mageSpire, octagon } from './spires'

/** The observatory and warded vault face the cross avenue from opposite ends of the city. */
export function arcaneWards(p: IslandPrefab, half: number, keep: number) {
  const east = p.appearance('Sternwarte', ['Osten', 'Westen']) === 'Osten' ? 1 : -1
  for (const sign of [-1, 1]) {
    const observatory = sign === east
    const x = sign * Math.floor(half * .68), z = -Math.min(20, keep - 7)
    const stone = observatory ? Block.Travertine : Block.VioletTuff
    octagon(p, x, z, 1, 13, 9, stone)
    octagon(p, x, z, 1, 12, 8, Block.Air)
    octagon(p, x, z, 13, 14, 10, Block.DockBrass)
    for (const s of [-1, 1]) {
      p.box(x + s * 9, 4, z - 2, x + s * 9, 9, z + 2, Block.VioletAbbeyWindow)
      p.box(x + s * 5, 5, z, x + s * 9, 5, z, Block.DockBrass)
      p.cell(x + s * 5, 4, z, Block.HangingLantern)
      p.box(x + s * 4, 1, z - 6, x + s * 2, 2, z - 6, observatory ? Block.Bookcase : Block.FreightCrate)
      p.cell(x + s * 3, 3, z - 6, observatory ? Block.PotionBottles : Block.CeramicJug)
    }
    p.box(x - 3, 1, z + 8, x + 3, 7, z + 10, Block.Air)
    p.box(x - 2, 8, z + 8, x + 2, 9, z + 10, Block.Air)
    if (observatory) {
      for (let level = 0; level < 7; level++) {
        const r = Math.ceil(9 * Math.sqrt(1 - (level / 7) ** 2))
        octagon(p, x, z, 15 + level, 15 + level, r, level === 0 ? Block.DockBrass : Block.BlueCeramic)
      }
      for (let i = 0; i < 64; i++) {
        const angle = Math.PI * i / 32, dx = Math.round(7 * Math.cos(angle)), dy = Math.round(7 * Math.sin(angle))
        p.cell(x + dx, 28 + dy, z, Block.DockBrass)
        p.cell(x - Math.round(dy * .45), 28 + Math.round(dy * .75), z + dx, Block.DockBrass)
      }
      p.cell(x, 28, z, Block.LeyLight)
      p.cell(x, 1, z - 3, Block.ChartPlinth)
      p.treasure(x + 3, 1, z - 3, [{ id: Item.Sunprism, count: 1 }])
    } else {
      for (const s of [-1, 1]) {
        mageSpire(p, x + s * 7, z - 3, 13, 3, 18, 11)
        p.box(x + s * 5, 1, z - 3, x + s * 5, 6, z + 1, Block.IronFence)
      }
      p.cell(x, 4, z - 7, Block.LeyLight)
      p.treasure(x - 2, 1, z - 4, [{ id: Item.SilverIngot, count: 2 }])
    }
  }
}
