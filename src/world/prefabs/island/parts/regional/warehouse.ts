import { Block } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import { approach, type RegionalMaterials } from './fittings'

/** Brick warehouse with working loading bays, a clerestory and a raised storage gallery. */
export function warehouse(p: IslandPrefab, { accent, furnishing, roof }: RegionalMaterials) {
  const { width: w, length: l, height: h, palette: { stone, beam, wood } } = p
  const loading = p.appearance('Ladebuchten', ['Mitteltor', 'Östliche Ladebucht', 'Doppeltor'])
  const bays = loading === 'Doppeltor' ? [-w + 2, w - 3] : [loading === 'Mitteltor' ? -1 : w - 3]
  p.foundation(w, l, stone, -1)
  p.box(-w, 0, -l, w, 0, l, Block.Concrete)
  for (const x of [-w, w]) {
    p.box(x, 1, -l, x, h, l, stone)
    for (let z = -l + 2; z <= l - 2; z += 3) {
      p.box(x, h - 3, z, x, h - 2, z + 1, Block.IronWindow + (p.rotation + 1) % 2)
    }
    p.box(x, h, -l, x, h, l, accent)
  }
  for (const z of [-l, l]) {
    p.box(-w, 1, z, w, h, z, stone)
    p.box(-w, h - 1, z, w, h - 1, z, accent)
    for (let x = -w + 1; x < w; x += 3) p.cell(x, h - 2, z, Block.IronWindow + p.rotation % 2)
  }
  p.box(-w - 1, h + 1, -l - 1, w + 1, h + 1, l + 1, roof ?? accent)
  p.box(-w + 2, h + 2, -l + 1, w - 2, h + 2, l - 1, Block.GraphiteClinker)
  const platform = l + 1
  p.box(-w, 0, platform, w, 0, platform + 1, Block.Concrete)
  for (const x of [-w, -2, 2, w]) p.post(x, 0, platform + 1, stone)
  for (const x of bays) {
    p.box(x, 1, l, x + 1, 3, l, Block.Air)
    p.box(x - 1, 4, l, x + 2, 4, l, accent)
    p.box(x, 4, l + 1, x + 1, 4, l + 2, roof ?? accent)
    p.cell(x - 1, 1, -l + 1, furnishing)
    p.workspot('stock', x, 2 - l, [x - 1, 1 - l], 1)
    approach(p, platform + 2, 0, x)
  }
  for (const x of [-w + 1, w - 1]) p.box(x, 1, -l + 1, x, 3, -l + 1, beam)
  p.box(-w + 1, 3, -l + 1, w - 1, 3, -l + 3, wood)
  p.box(-w + 1, 4, -l + 3, w - 1, 4, -l + 3, Block.IronFence)
  p.box(0, 1, -l + 1, 0, 3, -l + 1, Block.OakLadder + (p.rotation + 2) % 4)
  p.cell(1, 4, -l + 1, furnishing)
  p.lantern(-w + 1, 4, -l + 2)
  p.lantern(w - 1, 1, l - 2)
}
