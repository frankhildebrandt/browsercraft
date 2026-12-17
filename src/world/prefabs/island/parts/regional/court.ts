import { Block } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import { arch } from '../arch'
import { hillsideFooting } from '../hillside-footing'
import type { RegionalShape } from './design'
import { approach } from './fittings'

type Gate = 'Pfeiler' | 'Bogen' | 'Stufentor' | 'Ranken'
type Court = 'Allee' | 'Umgang' | 'Beet' | 'Wasserrinne' | 'Spiegel' | 'Gewölbe'

/** Side galleries can collapse independently of the ceremonial route to the altar. */
export function court(gate: Gate, precinct: Court): RegionalShape {
  return (p, { accent, furnishing }) => {
    const { width: w, length: l, height: h, palette: { stone } } = p
    const damage = p.appearance('Erhaltungszustand', ['Intakt', 'Offene Westseite', 'Offene Ostseite'])
    p.describe('Torbau', gate)
    p.describe('Weihehof', precinct)
    hillsideFooting(p, w, l, stone)
    p.box(-w, 0, -l, w, 0, l, stone)
    p.box(1 - w, 0, 1 - l, w - 1, 0, l - 1, accent)
    for (const x of [-w, w]) {
      const open = damage === (x < 0 ? 'Offene Westseite' : 'Offene Ostseite')
      for (const z of [-l, l]) {
        p.box(x, 1, z, x, h - 1, z, stone)
        p.cell(x, h, z, accent)
      }
      if (!open) {
        p.box(x, 1, 0, x, h - 1, 0, stone)
        p.box(x, h - 1, -l, x, h - 1, l, stone)
      }
      side(p, precinct, accent, Math.sign(x), open)
    }
    portal(p, gate, accent)
    p.box(-2, 1, 1 - l, 2, 1, 2 - l, stone)
    p.cell(0, 2, 1 - l, furnishing)
    for (const x of [-2, 2]) p.lantern(x, 2, 1 - l)
    p.box(0, 1, l, 1, 2, l, Block.Air)
    approach(p, l + 1)
  }
}

function portal(p: IslandPrefab, gate: Gate, accent: number) {
  const { width: w, length: l, height: h, palette: { stone, beam } } = p
  if (gate === 'Bogen') {
    p.place(arch, [0, 0, l], { halfWidth: w, height: 3 })
    return
  }
  for (const s of [-1, 1]) {
    const x = s * (w - 1)
    if (gate === 'Pfeiler') {
      p.box(x, 1, l, x, h + 1, l, stone)
      p.box(s * w, h + 2, l, x - s, h + 2, l, accent)
    }
    if (gate === 'Stufentor') {
      for (let i = 0; i <= w - 2; i++) p.box(s * (w - i), 1, l, s * (w - i), h + 2 - i, l, stone)
      p.box(s * 2, 1, l, s * 2, 4, l, accent)
      p.box(0, 4, l, s * 2, 4, l, accent)
    }
    if (gate === 'Ranken') {
      p.box(x, 1, l, x, h, l, beam)
      p.box(0, h, l, x, h, l, beam)
      p.box(0, h + 1, l, x, h + 1, l, Block.Leaves)
      p.box(x, h - 2, l - 1, x, h, l - 1, Block.Leaves)
      p.box(x, 1, l - 1, x, 2, l - 1, Block.RootWicker)
      p.box(x, h + 1, l - 1, x - s, h + 1, l, Block.Leaves)
      p.box(x - s, h + 2, l - 1, x, h + 2, l - 1, Block.Leaves)
      p.box(x - s, h - 1, l, x - s, h - 2, l, Block.RootWicker)
      p.cell(x - s, h - 3, l, Block.Moonbell)
      p.box(x - s, 0, l - 2, x - s, 0, l, Block.RootLoam)
      p.cell(x - s, 1, l - 2, Block.BogFern)
      p.cell(x - s, 1, l, Block.RootTotem)
    }
  }
}

/** Keep side chapels, reflecting pools and processional rows off the central walkway. */
function side(p: IslandPrefab, court: Court, accent: number, s: number, open: boolean) {
  const { width: w, length: l, height: h, palette: { stone } } = p
  const x = s * (w - 1)
  if (court === 'Umgang' || court === 'Gewölbe') {
    if (open) return
    const inner = x - s
    p.box(s * w, h, -l, inner, h, l, accent)
    for (const z of [-l, 0, l]) p.box(inner, 1, z, inner, h - 1, z, stone)
    if (court === 'Gewölbe') p.place(arch, [x, 0, 0], { halfWidth: l, height: 3 }, 1)
  }
  if (court === 'Allee') {
    for (let z = 2 - l; z < l; z += 2) {
      const y = open && z > 0 ? 1 : h - Number(z < 0)
      p.box(x, 1, z, x, y, z, stone)
      p.cell(x, y + 1, z, accent)
    }
  }
  if (court === 'Beet') {
    p.box(x, 1, 1 - l, x, 1, l - 1, Block.RootLoam)
    for (let z = 1 - l; z < l; z++) p.cell(x, 2, z, z % 2 ? Block.BogFern : p.palette.food.block)
  }
  if (court === 'Wasserrinne') {
    p.box(x, 0, 1 - l, x, 0, l - 1, Block.Water)
    p.box(x, 1, -l, x, 3, -l, stone)
    p.cell(x, 4, -l, accent)
    p.cell(x, 0, 0, p.palette.wood)
  }
  if (court === 'Spiegel') {
    p.box(x, 1, -l, x, h, -l, Block.QuartzPillar)
    p.box(x, 2, -l, s, h, -l, Block.RootAmberGlass + p.rotation % 2)
    p.box(x, 1, l - 2, x, 2, l - 2, accent)
    p.cell(x, 3, l - 2, Block.Sunlens)
  }
}
