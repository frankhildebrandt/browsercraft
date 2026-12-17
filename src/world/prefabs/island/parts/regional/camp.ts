import { Block } from '../../../../block-ids'
import { tent } from '../tent'
import { hillsideFooting } from '../hillside-footing'
import type { RegionalShape } from './design'
import { approach } from './fittings'

type Yard = 'Steinwand' | 'Pferch' | 'Packlager' | 'Akazie' | 'Tränke' | 'Seilmast' | 'Sonnensegel'

/** Pitch on the lee side, leaving a court between the entrance and the tent. */
export function camp(yard: Yard): RegionalShape {
  return (p, { accent, furnishing }) => {
    const { width: w, length: l, palette: { stone, beam } } = p
    const layout = p.appearance('Lageraufbau', ['Leeseite links', 'Leeseite rechts', 'Offener Vorhof'])
    const side = layout === 'Leeseite links' ? -1 : 1
    const x = side * w
    const back = layout === 'Offener Vorhof' ? 1 - l : -l
    const rear = back + 3
    p.describe('Lagerplatz', yard)
    hillsideFooting(p, w, l, stone)
    p.box(-w, 0, -l, w, 0, l, stone)
    p.place(tent, [0, 0, back + 1], { halfWidth: w - 1, halfLength: 2, ochre: layout !== 'Leeseite links' })
    if (layout !== 'Offener Vorhof') p.box(x, 1, -l, x, 2, l - 1, stone)
    p.box(1 - w, 0, l, w - 1, 0, l, accent)
    p.cell(x, 1, l, furnishing)
    if (yard !== 'Tränke') p.lantern(-x, 1, l)
    if (yard === 'Steinwand') {
      for (let z = rear; z < l; z++) {
        const height = l - z
        p.box(-x, 1, z, -x, height, z, stone)
        p.cell(-x, height + 1, z, accent)
      }
      p.box(-x + side, 1, rear + 1, -x + side, 1, l - 1, Block.FreightCrate)
    }
    if (yard === 'Pferch') {
      p.box(-x, 1, rear, -x, 1, l - 1, Block.OakFence)
      for (const z of [rear, l - 1]) p.box(-x, 1, z, -2 * side, 1, z, Block.OakFence)
      p.cell(-x + side, 1, l - 2, Block.HayBale)
    }
    if (yard === 'Packlager' || yard === 'Sonnensegel') {
      for (const u of [-2, 2]) p.box(u, 1, l - 1, u, 3, l - 1, beam)
      p.box(-2, 4, l - 1, 2, 4, l - 1, beam)
      if (yard === 'Packlager') {
        p.box(-w + 1, 1, 1, -2, 1, l - 2, Block.FreightCrate)
        p.cell(-3, 2, 1, Block.RopeCoil)
      } else {
        p.box(-2, 4, rear, 2, 4, l - 2, Block.CanvasLinen)
        p.box(-2, 4, l, 2, 4, l, Block.CanvasOchre)
      }
    }
    if (yard === 'Tränke') {
      p.box(-x + side, 0, rear + 1, -x + side, 0, l - 1, Block.Water)
      p.box(-x, 1, rear + 1, -x, 1, l - 1, beam)
      for (const z of [rear, l]) p.box(-x, 1, z, -x, 3, z, beam)
      const pitch = Block.OchreCanvasRoof + (p.rotation + (side < 0 ? 3 : 1)) % 4
      p.box(-x, 3, rear, -x, 3, l, beam)
      p.box(-x, 4, rear, -x, 4, l, Block.CanvasOchre)
      p.box(-x + side, 4, rear, -x + side, 4, l, pitch)
      p.box(-x + side, 1, rear, -x + side, 2, rear, accent)
      p.lantern(-x + side, 3, rear)
      p.cell(-x + side, 1, l, Block.CeramicJug)
    }
    if (yard === 'Akazie') {
      p.box(-x + side, 1, l - 2, -x + side, 4, l - 2, Block.AcaciaLog)
      p.box(-x, 5, l - 3, -2 * side, 5, l, Block.AcaciaLeaves)
      p.box(-x + side, 6, l - 2, -3 * side, 6, l - 1, Block.AcaciaLeaves)
    }
    if (yard === 'Seilmast') {
      p.box(-x, 1, l - 1, -x, 6, l - 1, beam)
      p.box(-x, 6, l - 1, -side, 6, l - 1, beam)
      p.box(-side * 2, 4, l - 1, -side * 2, 5, l - 1, Block.WindCloth)
      p.cell(side * 2, 1, l - 1, Block.RopeCoil)
    }
    approach(p, l + 1)
  }
}
