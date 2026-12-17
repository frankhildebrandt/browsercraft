import { Block } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import { arch } from '../arch'
import { hillsideFooting } from '../hillside-footing'
import type { RegionalShape } from './design'
import { approach } from './fittings'

type Bay = 'Felsdurchlass' | 'Laderampe' | 'Wachstube' | 'Werkbänke' | 'Loggia' | 'Lichtergang'
  | 'Vorratsgang' | 'Salzlager' | 'Tränke' | 'Zeltdach'

/** Through street with local stalls and a route for two travellers abreast. */
export function arcade(bay: Bay): RegionalShape {
  return (p, { accent, furnishing, roof }) => {
    const { width: w, length: l, height: h, palette: { stone, beam, wood } } = p
    const plan = p.appearance('Stände', ['Mittelpassage', 'Torweg rechts', 'Torweg links'])
    const passage = plan === 'Mittelpassage' ? 0 : plan === 'Torweg rechts' ? 1 : -1
    p.describe('Nischen', bay)
    hillsideFooting(p, w, l, stone)
    p.box(-w, 0, -l, w, 0, l, stone)
    p.box(passage, 0, -l, passage + 1, 0, l, accent)
    for (const z of [-l, l]) p.place(arch, [0, 0, z], { halfWidth: w, height: 3 })
    for (const x of [-w, w]) {
      const inner = x - Math.sign(x)
      for (const z of [-l, 0, l]) p.box(x, 1, z, x, h, z, beam)
      p.box(x, h, -l, x, h, l, accent)
      p.box(inner, 1, 1 - l, inner, 1, l - 1, wood)
      p.box(x, h + 1, -l, inner, h + 1, l, roof ?? accent)
      p.cell(inner, 2, 2 - l, furnishing)
      p.lantern(inner, 2, l - 2)
      stall(p, bay, x, inner, accent)
    }
    for (const z of [-l, l]) p.box(passage, 1, z, passage + 1, 2, z, Block.Air)
    approach(p, l + 1, 0, passage)
  }
}

function stall(p: IslandPrefab, bay: Bay, x: number, inner: number, accent: number) {
  const { length: l, height: h, palette: { stone, beam } } = p
  if (bay === 'Loggia' || bay === 'Felsdurchlass') {
    for (const z of [-l, 0, l]) p.box(inner, 1, z, inner, h, z, stone)
    for (const end of [-1, 1]) p.box(x, 3, end * (l - 1), inner, h, end * l, accent)
    if (bay === 'Felsdurchlass') p.box(0, h + 1, -1, x, h + 2, 1, stone)
  }
  if (bay === 'Vorratsgang' || bay === 'Wachstube') {
    p.box(x, 1, -l, x, h - 1, l, stone)
    p.box(x, 2, -1, x, 2, 1, Block.IronWindow + (p.rotation + 1) % 2)
    if (bay === 'Vorratsgang') {
      p.box(0, h + 1, -l, x, h + 1, l, accent)
      p.box(inner, 2, -1, inner, 3, 0, Block.FreightCrate)
    } else {
      p.box(inner, 1, -l, inner, h, -l, stone)
      p.cell(inner, 2, 0, Block.WoodenSeat)
    }
  }
  if (bay === 'Laderampe' || bay === 'Werkbänke') {
    p.box(x, 1, 1 - l, x, 1, l - 1, beam)
    for (const z of [-1, 1]) p.box(x, 1, z, x, h, z, beam)
    if (bay === 'Werkbänke') {
      p.cell(inner, 2, 0, Block.MarketScale)
      p.cell(x, 2, 0, Block.Furnace)
    } else {
      p.box(x, h, -1, 0, h, -1, beam)
      p.box(inner, 3, -1, inner, h - 1, -1, Block.HempBridgeHanger)
    }
  }
  if (bay === 'Salzlager') {
    p.box(x, 1, 1 - l, x, 2, l - 1, Block.IvoryTile)
    p.box(x, 3, -1, x, 3, 1, accent)
    p.box(x, h + 2, -l, inner, h + 2, l, Block.IvoryTile)
    p.box(x, 3, -l, x, h + 3, -l, accent)
    p.box(x, 3, l, x, h + 3, l, accent)
    for (const z of [-2, 2]) p.box(x, h + 3, z, inner, h + 3, z, Block.LimeRib)
    p.cell(inner, 2, 0, Block.MarketScale)
  }
  if (bay === 'Tränke') {
    p.box(x, 1, 1 - l, x, 1, l - 1, stone)
    p.box(inner, 1, 1 - l, inner, 1, l - 1, stone)
    p.box(inner, 0, 2 - l, inner, 0, l - 2, Block.Water)
    p.box(inner, 1, 2 - l, inner, 2, l - 2, Block.Air)
    p.cell(inner, 2, 1 - l, Block.CeramicJug)
  }
  if (bay === 'Zeltdach') {
    for (let z = -l; z <= l; z++) p.box(inner, h, z, 0, h, z, z % 2 ? Block.CanvasLinen : Block.CanvasOchre)
    p.box(inner, h - 1, -l, inner, h - 1, l, Block.CanvasLinen)
  }
  if (bay === 'Lichtergang') for (let z = 1 - l; z < l; z += 2) {
    p.box(x, h - 1, z, x, h, z, Block.IronBridgeHanger)
    p.lantern(x, h - 2, z)
  }
}
