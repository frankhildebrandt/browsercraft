import { Block } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import { arch } from '../arch'
import { hillsideFooting } from '../hillside-footing'
import type { RegionalShape } from './design'
import { approach, railing } from './fittings'
import { regionalRoof, type Roof } from './roof'

type Base = 'Streben' | 'Bogenfuß' | 'Stube'
type Crown = Extract<Roof, 'Giebel' | 'Pult' | 'Walm'> | 'Zinnen' | 'Baldachin' | 'Signalbaum' | 'Fernrohr'

/** Leave the full-height ladder shaft behind the viewing area, clear of the upper roof. */
export function lookout(base: Base, crown: Crown): RegionalShape {
  return (p, { accent, furnishing, roof }) => {
    const { width: w, length: l, height: h, palette: { stone, beam, wood } } = p
    const placement = p.appearance('Aussichtsplattform', ['Balkon links', 'Balkon rechts', 'Umlauf'])
    const left = -w - Number(placement !== 'Balkon rechts'), right = w + Number(placement !== 'Balkon links')
    p.describe('Turmfuß', base)
    p.describe('Aufbau', crown)
    hillsideFooting(p, w, l, stone)
    p.box(-w, 0, -l, w, 0, l, accent)
    for (const x of [-w, w]) for (const z of [-l, l]) {
      p.box(x, 1, z, x, h, z, beam)
      if (x === -w ? left < -w : right > w) p.cell(x + Math.sign(x), h - 1, z, beam)
    }
    supports(p, base)
    p.box(left, h, -l, right, h, l, wood)
    p.place(railing, [0, 0, 0], { minX: left, maxX: right, minZ: -l, maxZ: l, y: h + 1 })
    p.box(left, h + 1, l, right, h + 1, l, Block.OakFence)
    p.box(-1, 1, -l, 1, h + 1, -l, stone)
    p.box(0, 1, 1 - l, 0, h, 1 - l, Block.OakLadder + (p.rotation + 2) % 4)
    p.cell(1 - w, h + 1, 0, furnishing)
    p.lantern(w - 1, h + 1, 0)
    balcony(p, crown, roof ?? accent)
    approach(p, l + 1)
  }
}

function supports(p: IslandPrefab, base: Base) {
  const { width: w, length: l, height: h, palette: { stone, beam } } = p
  if (base === 'Bogenfuß') {
    for (const z of [-l, 0, l]) {
      p.place(arch, [0, 0, z], { halfWidth: w, height: 4 })
      p.box(-w, h - 1, z, w, h - 1, z, stone)
    }
  }
  for (const x of [-w, w]) {
    if (base === 'Stube') {
      p.box(x, 1, 1 - l, x, h - 1, l - 1, p.palette.wood)
      p.box(x, 2, -1, x, 3, 1, Block.OakWindow + (p.rotation + 1) % 2)
      p.box(x, 1, -l, 0, h - 1, -l, stone)
      p.box(x, 1, l, Math.sign(x) * 2, h - 1, l, p.palette.wood)
      const s = Math.sign(x)
      p.box(x, 4, l, 0, h - 1, l, p.palette.wood)
      p.box(x, h - 1, l, 0, h - 1, l, beam)
      p.box(s * 2, 1, l, s * 2, 4, l, beam)
      p.cell(s * 2, 3, l, Block.OakWindow + p.rotation % 2)
      p.cell(s, 4, l, Block.BrassPanel)
      p.cell(x - Math.sign(x), 1, 1 - l, Block.WoodenSeat)
    }
    if (base === 'Streben') {
      for (const end of [-1, 1]) for (let i = 1; i <= l; i++) {
        const z = end * (l - i)
        p.box(x, h - 3 + Math.min(i - 1, 2), z, x, h - 1, z, beam)
      }
    }
  }
}

function balcony(p: IslandPrefab, crown: Crown, tile: number) {
  const { width: w, length: l, height: h, palette: { beam } } = p
  if (crown === 'Zinnen') {
    for (const z of [-l, l]) for (let x = -w; x <= w; x += 2) p.box(x, h + 1, z, x, h + 2, z, tile)
    return
  }
  if (crown === 'Signalbaum') {
    p.box(-w, h + 1, -l, -w, h + 6, -l, beam)
    p.box(-w, h + 5, -l, 1, h + 5, -l, beam)
    p.box(0, h + 3, -l, 0, h + 4, -l, Block.HempBridgeHanger)
    p.lantern(0, h + 2, -l)
    p.cell(-w, h + 7, -l, Block.CobaltVane)
    p.box(-w + 1, h + 6, -l, -w + 2, h + 6, -l, Block.WindCloth)
    for (const x of [-w, w]) {
      p.box(x, h + 1, 0, x, h + 3, 0, beam)
      p.box(x, h + 1, l, x, h + 3, l, beam)
    }
    for (let z = 0; z <= l; z++) {
      const panel = z % 2 === 0 ? Block.CanvasLinen : Block.CanvasOchre
      p.box(-w, h + 4, z, w, h + 4, z, panel)
    }
    return
  }
  if (crown === 'Fernrohr') {
    p.cell(-1, h + 1, l - 1, Block.ChartPlinth)
    p.box(-1, h + 2, l - 1, -1, h + 2, l, Block.TelescopeTube)
    p.cell(1, h + 1, l - 1, Block.WoodenSeat)
    return
  }
  for (const x of [-w, w]) for (const z of [-l, l]) p.box(x, h + 1, z, x, h + 3, z, beam)
  if (crown === 'Baldachin') {
    for (const x of [-w, w]) p.box(x, h + 3, -l, x, h + 3, l, beam)
    for (const z of [-l, 0, l]) p.box(-w, h + 4, z, w, h + 4, z, tile)
    p.box(-1, h + 5, -l, 1, h + 5, l, tile)
  } else {
    if (crown === 'Pult') p.box(w, h + 4, -l, w, h + 3 + Math.floor(w * .65), l, beam)
    p.place(regionalRoof, [0, 0, 0], { form: crown, width: w, length: l, eaves: h + 4, rise: .65, tile })
  }
}
