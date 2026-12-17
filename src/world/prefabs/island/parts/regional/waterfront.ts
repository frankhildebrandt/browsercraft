import { Block } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import type { RegionalShape } from './design'
import { railing } from './fittings'
import { regionalRoof, roofHeight, type Roof } from './roof'

type Quay = 'Bootshaus' | 'Kran' | 'Hochsitz' | 'Schöpfwerk' | 'Lichtpfad'

/** Keep each quay's working side opposite the landing so both lanes stay passable. */
export function waterfront(form: Roof, quay: Quay): RegionalShape {
  return (p, { accent, furnishing, roof }) => {
    const { width: w, length: l, height: h, palette: { beam, wood, stone } } = p
    const pier = p.appearance('Landung', ['Gerader Steg', 'Seitensteg links', 'Seitensteg rechts'])
    const x = pier === 'Gerader Steg' ? 0 : pier === 'Seitensteg links' ? 1 - w : w - 2
    const side = x < 0 ? 1 : -1
    p.describe('Kai', quay)
    p.describe('Dachform', form)
    for (const px of [-w, 0, w]) for (const pz of [-l, 0, l]) p.post(px, 0, pz, pz === l ? stone : beam)
    p.box(-w, 0, -l, w, 0, l, wood)
    p.box(x, 0, l + 1, x + 1, 0, l + 3, accent)
    for (const px of [x, x + 1]) p.post(px, 0, l + 3, stone)
    p.place(railing, [0, 0, 0], { minX: -w, maxX: w, minZ: -l, maxZ: l, y: 1 })

    const cover = { width: w, length: l - 1, eaves: h, rise: .7, tile: roof ?? accent, form }
    for (const px of [-w, w]) {
      const top = roofHeight(cover, px, 0)
      for (const pz of [-l, l - 2]) p.box(px, 1, pz, px, top - 1, pz, beam)
      p.box(px, top - 1, -l, px, top - 1, l - 2, accent)
      if (quay === 'Bootshaus') {
        p.box(px, 1, -l, px, top - 1, 0, wood)
        p.box(px, 2, 2 - l, px, 2, 0, Block.OakWindow + (p.rotation + 1) % 2)
        p.box(px, 1, -l, 0, h - 1, -l, beam)
        p.cell(Math.sign(px) * 2, 2, -l, Block.CopperWindow + p.rotation % 2)
      }
    }
    p.place(regionalRoof, [0, 0, -1], cover)
    p.cell(w - 1, 1, 1 - l, furnishing)
    p.lantern(1 - w, 1, 1 - l)
    equipment(p, quay, side, accent)
    const bottom = Math.max(-3, p.ground(x, l + 4) + 1)
    if (bottom <= 0) p.box(x, bottom, l + 4, x, 0, l + 4, Block.OakLadder + (p.rotation + 2) % 4)
    p.access(x, l + 3, 0)
  }
}

function equipment(p: IslandPrefab, type: Quay, side: number, accent: number) {
  const { width: w, length: l, height: h, palette: { beam, wood } } = p
  const x = side * (w - 1)
  if (type === 'Lichtpfad') {
    for (const u of [-w, w]) for (const z of [-2, 0, l]) {
      p.box(u, 1, z, u, 2, z, beam)
      p.lantern(u, 3, z)
    }
    p.box(x, 1, -1, x, 1, 2, Block.WoodenSeat)
  }
  if (type === 'Bootshaus') {
    p.box(x, 1, 0, x, 1, l - 2, Block.Bench)
    p.cell(x, 2, 0, Block.RopeCoil)
    p.cell(x, 1, l, Block.MooringBollard)
  }
  if (type === 'Kran' || type === 'Schöpfwerk') {
    const y = type === 'Kran' ? h + 1 : 3
    p.box(x, 1, l - 1, x, y, l - 1, beam)
    p.box(x, y, l - 2, x, y, l + 2, wood)
    p.box(x, 2, l + 2, x, y - 1, l + 2, Block.HempBridgeHanger)
    p.cell(x, 1, l + 2, type === 'Kran' ? Block.FreightCrate : Block.WickerBlock)
    p.cell(x - side, 1, l - 1, Block.RopeCoil)
    if (type === 'Kran') {
      p.box(x, y + 1, l - 1, x, y + 1, l + 1, beam)
      p.cell(x, y - 1, l, Block.BrassPanel)
      p.cell(x, y, l - 2, Block.IronCasement)
      p.box(x - side, 1, l, x, 1, l, Block.FreightCrate)
      p.cell(x, 2, l, Block.FreightCrate)
    }
  }
  if (type === 'Hochsitz') {
    const high = h + 1
    for (const u of [x - side, x + side]) p.box(u, 1, l, u, high, l, beam)
    p.box(x - 1, high, l - 1, x + 1, high, l + 1, wood)
    p.box(x - 1, high + 1, l + 1, x + 1, high + 1, l + 1, accent)
    p.lantern(x + side, high + 2, l + 1)
    p.box(x + side, high + 1, l - 1, x + side, high + 3, l - 1, beam)
    p.box(x + side, high + 3, l, x + side, high + 3, l + 1, beam)
    p.box(x - 1, high + 4, l - 1, x + 1, high + 4, l + 1, Block.CanvasLinen)
    p.box(x - 1, high + 4, l, x + 1, high + 4, l, accent)
    p.cell(x - side, high, l - 1, Block.Air)
    p.box(x - side, 1, l - 1, x - side, high, l - 1, Block.OakLadder + p.rotation)
  }
}
