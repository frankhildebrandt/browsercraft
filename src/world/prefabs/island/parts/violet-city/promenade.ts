import { Block, Item } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'

import { marketCanopy } from '../toolkit/violet-roofs'
import type { PrefabBuilder } from '../../prefab-builder'

export function market(p: PrefabBuilder, x: number, z: number, library: boolean) {
  for (const dx of [-4, 4]) for (const dz of [-3, 3]) {
    p.box(x + dx, 1, z + dz, x + dx, 5, z + dz, Block.BirchLog)
    p.cell(x + dx, 4, z + dz + 1, Block.PaperLantern)
  }
  p.place(marketCanopy, [x, 7, z], { halfWidth: 5, halfLength: 4 })
  p.box(x - 3, 1, z - 2, x + 3, 1, z - 2, Block.OakParquet)
  for (const dx of [-2, 2]) p.cell(x + dx, 2, z - 2, library ? Block.Bookcase : Block.FreightCrate)
}

export function promenade(p: IslandPrefab, half: number, keep: number, focus: string, compact = false) {
  if (compact) {
    market(p, 29, 13, focus === 'Bibliothek')
    p.treasure(29, 1, 14, [{ id: Item.Duskberries, count: 4 }])
    return
  }
  const side = p.appearance('Marktseite', [-1, 1])
  const first = keep + 15
  const stop = half - 24
  for (let z = first; z <= stop; z += 18) {
    market(p, side * 14, z, focus === 'Bibliothek' || (z - first) % 36 === 0)
    const x = -side * 13
    p.box(x - 4, 0, z - 4, x + 4, 0, z + 4, Block.Meadow)
    p.box(x, 1, z, x, 6, z, Block.BirchLog)
    p.box(x - 3, 5, z - 2, x + 3, 7, z + 2, Block.MapleLeaves)
    p.box(x - 2, 7, z - 3, x + 2, 8, z + 3, Block.MapleLeaves)
    p.cell(x + side * 4, 1, z, Block.UpholsteredBench)
    for (const s of [-1, 1]) {
      p.box(s * 5, 1, z + 3, s * 5, 4, z + 3, Block.IronFence)
      p.cell(s * 5, 5, z + 3, Block.QuartzLantern)
    }
  }
  p.treasure(side * 14, 1, first + 1, [{ id: Item.Duskberries, count: 4 }])
}

export function fountain(p: PrefabBuilder, x: number, z: number) {
  for (const r of [4, 3]) {
    const y = r === 4 ? 0 : 1
    p.box(x - r, y, z - 2, x + r, y, z + 2, Block.BasinMosaic)
    p.box(x - 2, y, z - r, x + 2, y, z + r, Block.BasinMosaic)
  }
  p.box(x - 2, 1, z - 2, x + 2, 1, z + 2, Block.Water)
  p.box(x, 1, z, x, 4, z, Block.Marble)
  p.box(x - 1, 5, z - 1, x + 1, 5, z + 1, Block.DockBrass)
  p.cell(x, 6, z, Block.RootVioletGlass)
  p.cell(x, 7, z, Block.Amethyst)
}
