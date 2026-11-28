import { Block } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import { arch } from '../arch'
import { approach, type RegionalMaterials } from './fittings'

/** Ruined precinct with linked pillars, a raised altar and an offset side entrance. */
export function court(p: IslandPrefab, { accent, furnishing }: RegionalMaterials) {
  const { width: w, length: l, height: h, palette: { stone } } = p
  const damage = p.appearance('Erhaltungszustand', ['Intakt', 'Offene Westseite', 'Offene Ostseite'])
  p.foundation(w, l, stone, -1)
  p.box(-w, 0, -l, w, 0, l, stone)
  p.box(-w + 1, 0, -l + 1, w - 1, 0, l - 1, accent)
  for (const x of [-w, w]) {
    const open = (x < 0 && damage === 'Offene Westseite') || (x > 0 && damage === 'Offene Ostseite')
    for (const z of [-l, 0, l]) {
      if (open && z === 0) continue
      p.box(x, 1, z, x, h - 1, z, stone)
      p.cell(x, h, z, accent)
    }
    if (!open) p.box(x, h - 1, -l, x, h - 1, l, stone)
  }
  p.place(arch, [0, 0, l], { halfWidth: w, height: 3 })
  p.box(-2, 1, -l + 1, 2, 1, -l + 2, stone)
  p.cell(0, 2, -l + 1, furnishing)
  for (const x of [-2, 2]) p.lantern(x, 2, -l + 1)
  p.box(0, 1, l, 1, 2, l, Block.Air)
  approach(p, l + 1)
}

/** Kiln and covered workshop, with a maintenance aisle beside the flue. */
export function kiln(p: IslandPrefab, { accent, furnishing, roof }: RegionalMaterials) {
  const { width: w, length: l, height: h, palette: { stone, beam } } = p
  const plan = p.appearance('Ofenanlage', ['Einzelzug', 'Doppelzug', 'Seitenschlot'])
  p.foundation(w, l, stone, -1)
  p.box(-w, 0, -l, w, 0, l, stone)
  const chimney = (x: number, length: number) => {
    p.box(x - 1, 1, -l, x + 1, 3, -l + 1, stone)
    p.box(x, 4, -l, x, length, -l, accent)
    p.cell(x, 1, -l + 1, Block.Furnace)
    p.cell(x, length, -l, Block.CutStone)
  }
  const x = plan === 'Seitenschlot' ? -w + 1 : 0
  chimney(x, h + 3)
  if (p.design.residents?.includes('potter')) p.workspot('stoke', x, 2 - l, [x, 1 - l], 1)
  if (plan === 'Doppelzug') chimney(w - 1, h + 2)
  const front = l - 1
  for (const side of [-w, w]) {
    p.box(side, 1, front, side, h - 1, front, beam)
    p.box(side, 1, -l, side, h - 1, -l, stone)
    p.box(side, h - 1, -l, side, h - 1, front, accent)
  }
  p.box(-w, h, -l, w, h, front, roof ?? accent)
  p.cell(x, h, -l, accent)
  p.cell(w - 1, 1, 0, furnishing)
  if (p.design.residents?.includes('miner')) p.workspot('stock', w - 2, 0, [w - 1, 0], 1)
  p.lantern(-w + 1, 1, 0)
  approach(p, l + 1)
}
