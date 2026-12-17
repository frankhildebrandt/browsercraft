import { Block } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import { hillsideFooting } from '../hillside-footing'
import type { RegionalShape } from './design'
import { approach } from './fittings'
import { regionalRoof, roofHeight, type Roof } from './roof'

type Shop = 'Windfang' | 'Gerüst' | 'Holzschuppen' | 'Glaswand'

/** Run each flue through its own roof course, keeping the stokehole and stockroom accessible. */
export function kiln(form: Roof, workshop: Shop): RegionalShape {
  return (p, { accent, furnishing, roof }) => {
    const { width: w, length: l, height: h, palette: { stone, beam } } = p
    const plan = p.appearance('Ofenanlage', ['Einzelzug', 'Doppelzug', 'Seitenschlot'])
    const cover = { width: w, length: l, eaves: h, rise: .65, tile: roof ?? accent, form }
    p.describe('Werkstatt', workshop)
    p.describe('Dachform', form)
    hillsideFooting(p, w, l, stone)
    p.box(-w, 0, -l, w, 0, l, stone)
    for (const side of [-w, w]) {
      const high = roofHeight(cover, side, 0)
      p.box(side, 1, l - 1, side, high - 1, l - 1, beam)
      p.box(side, 1, -l, side, high - 1, -l, stone)
      p.box(side, high - 1, -l, side, high - 1, l - 1, accent)
      fitWorkshop(p, workshop, side, high)
    }
    p.place(regionalRoof, [0, 0, 0], cover)
    const x = plan === 'Seitenschlot' ? 1 - w : 0
    const flue = (u: number, rise: number) => {
      const top = roofHeight(cover, u, -l) + rise
      p.box(u - 1, 1, -l, u + 1, 3, 1 - l, stone)
      p.box(u, 4, -l, u, top, -l, accent)
      p.cell(u, 1, 1 - l, Block.Furnace)
      p.cell(u, top, -l, Block.CutStone)
    }
    flue(x, 3)
    if (plan === 'Doppelzug') flue(w - 1, 2)
    if (p.design.residents?.includes('potter')) p.workspot('stoke', x, 2 - l, [x, 1 - l], 1)
    p.cell(w - 1, 1, 0, furnishing)
    if (p.design.residents?.includes('miner')) p.workspot('stock', w - 2, 0, [w - 1, 0], 1)
    p.lantern(1 - w, 1, 0)
    approach(p, l + 1)
  }
}

function fitWorkshop(p: IslandPrefab, type: Shop, x: number, height: number) {
  const { length: l, palette: { beam, stone } } = p
  const inner = x - Math.sign(x)
  if (type === 'Windfang') {
    p.box(x, 1, 0, x, height - 2, l - 1, stone)
    p.box(x, 1, l - 1, Math.sign(x) * 2, 3, l - 1, stone)
    p.cell(inner, 2, l - 1, Block.CopperWindow + p.rotation % 2)
    const jamb = Math.sign(x) * 2
    p.box(jamb, 1, l, jamb, height - 1, l, beam)
    p.cell(jamb, 3, l, Block.CopperGrille)
    p.box(jamb, height - 1, l, 0, height - 1, l, Block.BrassPanel)
    p.cell(inner, 1, l, Block.CutStone)
    p.lantern(inner, 2, l)
  }
  if (type === 'Glaswand') {
    p.box(x, 1, 1 - l, x, 1, l - 2, stone)
    p.box(x, 2, 1 - l, x, height - 2, l - 2, Block.ClearBasaltWindow + (p.rotation + 1) % 2)
    for (let z = 1 - l; z < l - 1; z += 3) p.box(x, 2, z, x, height - 1, z, beam)
  }
  if (type === 'Gerüst') {
    for (const z of [-1, l - 2]) p.box(x, 1, z, x, height - 1, z, beam)
    for (const y of [1, 3]) p.box(x, y, -1, x, y, l - 2, p.palette.wood)
    p.cell(x, 2, 0, Block.FreightCrate)
    p.cell(x, 2, 1, Block.CeramicJug)
  }
  if (type === 'Holzschuppen') {
    p.box(x, 1, 1 - l, x, height - 2, l - 2, beam)
    p.box(inner, 1, 1, inner, 2, l - 2, Block.SplitFirewood)
  }
}
