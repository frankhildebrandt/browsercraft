import { Block, Item } from '../../block-ids'
import type { PrefabBuilder } from '../island/prefab-builder'
import { arch, chamber, drapery, pendant } from './vault'

export const quarters = ['Apotheke', 'Beinhaus', 'Tuchmarkt', 'Totenarchiv'] as const
type Quarter = typeof quarters[number]
interface District { w: number; l: number; trade: Quarter; accent: number }

function bay(p: PrefabBuilder, trade: Quarter, x: number, z: number) {
  switch (trade) {
    case 'Apotheke':
      p.box(x - 2, 1, z, x + 2, 1, z, Block.BasaltBricks)
      p.cell(x - 1, 2, z, Block.CeramicJug)
      p.cell(x + 2, 2, z, Block.SporeLantern)
      p.cell(x, 2, z, Block.PearlShell)
      drapery(p, x, z, 7)
      for (const side of [-1, 1]) {
        p.box(x + side * 3, 1, z, x + side * 3, 8, z, Block.EbonyLog)
        p.box(x + side * 3, 8, z, x + side * 3, 8, z + 2, Block.EbonyLog)
      }
      p.box(x - 3, 8, z + 2, x + 3, 8, z + 2, Block.MortuarySilk)
      p.box(x - 2, 1, z + 2, x, 1, z + 4, Block.BasaltBricks)
      p.cell(x - 1, 1, z + 3, Block.GraveBrine)
      p.cell(x + 2, 1, z + 3, Block.FreightCrate)
      break
    case 'Beinhaus':
      p.box(x - 1, 1, z - 2, x + 1, 1, z + 2, Block.CryptMasonry)
      p.box(x - 1, 2, z - 1, x + 1, 2, z + 1, Block.OssuaryRelief)
      p.cell(x, 2, z + 2, Block.SkullKeystone)
      break
    case 'Tuchmarkt':
      drapery(p, x, z, 5)
      p.box(x - 3, 1, z, x - 3, 6, z, Block.EbonyLog)
      p.box(x + 3, 1, z, x + 3, 6, z, Block.EbonyLog)
      p.cell(x, 1, z, Block.FreightCrate)
      p.cell(x + 1, 1, z, Block.WickerStool)
      break
    case 'Totenarchiv':
      p.box(x - 2, 1, z, x + 2, 3, z, Block.Bookcase)
      p.cell(x, 1, z + 2, Block.DiningTable)
      p.cell(x, 2, z + 2, Block.CopperLantern)
  }
}

export function district(p: PrefabBuilder, { w, l, trade, accent }: District) {
  chamber(p, w, l, 14)
  p.box(-2, 0, -l, 2, 0, l, Block.RunePavement)
  for (const side of [-1, 1]) {
    const z = side * (l - 5)
    arch(p, z, 7, 6)
    for (const x of [5 - w, w - 5]) {
      bay(p, trade, x, z)
      pendant(p, x, 5, z - side * 3, 14)
    }
    for (const z of [-6, 6]) {
      p.box(side * (w - 2), 3, z, side * (w - 2), 8, z, Block.MortuarySilk)
      p.cell(side * (w - 2), 9, z, accent)
    }
  }
  const loot = { Apotheke: Item.MistBerries, Beinhaus: Item.Opal, Tuchmarkt: Block.MortuarySilk, Totenarchiv: Item.SilverIngot }
  p.treasure(w - 6, 1, 2, [{ id: loot[trade], count: 2 }, { id: Block.CopperLantern, count: 1 }])
}

/** Cut a pointed doorway through the end of a room into the pre-lined gallery. */
export function doorway(p: PrefabBuilder, _: undefined) {
  p.box(-3, 1, -1, 3, 5, 1, Block.Air)
  p.box(-2, 6, -1, 2, 6, 1, Block.Air)
  p.box(-1, 7, -1, 1, 7, 1, Block.Air)
  arch(p, 0, 4, 5)
}
