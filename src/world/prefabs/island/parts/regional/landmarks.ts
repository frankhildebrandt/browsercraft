import { Block } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import { arch } from '../arch'
import { tent } from '../tent'
import { approach, railing, type RegionalMaterials } from './fittings'

/** Two-level observation post with a ladder shaft and a clear sight line from the deck. */
export function lookout(p: IslandPrefab, { accent, furnishing, roof }: RegionalMaterials) {
  const { width: w, length: l, height: h, palette: { stone, beam, wood } } = p
  const placement = p.appearance('Aussichtsplattform', ['Balkon links', 'Balkon rechts', 'Umlauf'])
  const left = -w - Number(placement !== 'Balkon rechts'), right = w + Number(placement !== 'Balkon links')
  p.foundation(w, l, stone, -1)
  p.box(-w, 0, -l, w, 0, l, accent)
  for (const x of [-w, w]) for (const z of [-l, l]) {
    p.box(x, 1, z, x, h + 2, z, beam)
    if (x === -w ? left < -w : right > w) p.cell(x + Math.sign(x), h - 1, z, beam)
  }
  p.box(left, h, -l, right, h, l, wood)
  p.place(railing, [0, 0, 0], { minX: left, maxX: right, minZ: -l, maxZ: l, y: h + 1 })
  p.box(left, h + 1, l, right, h + 1, l, Block.OakFence)
  for (const x of [-w, w]) p.box(x, h + 2, -l, x, h + 2, l, accent)
  for (const z of [-l, 0, l]) p.box(-w, h + 3, z, w, h + 3, z, roof ?? accent)
  p.box(-1, 1, -l, 1, h + 1, -l, stone)
  const ladder = Block.OakLadder + (p.rotation + 2) % 4
  p.cell(0, h, -l + 1, Block.Air)
  p.box(0, 1, -l + 1, 0, h, -l + 1, ladder)
  p.cell(-w + 1, h + 1, 0, furnishing)
  p.lantern(w - 1, h + 1, 0)
  approach(p, l + 1)
}

/** Open way station with arches, a windbreak and a roofed merchandise bay. */
export function arcade(p: IslandPrefab, { accent, furnishing, roof }: RegionalMaterials) {
  const { width: w, length: l, height: h, palette: { stone, beam, wood } } = p
  const plan = p.appearance('Stände', ['Mittelpassage', 'Torweg rechts', 'Torweg links'])
  const passage = plan === 'Mittelpassage' ? 0 : plan === 'Torweg rechts' ? 1 : -1
  p.foundation(w, l, stone, -1)
  p.box(-w, 0, -l, w, 0, l, stone)
  p.box(passage, 0, -l, passage + 1, 0, l, accent)
  for (const z of [-l, l]) p.place(arch, [0, 0, z], { halfWidth: w, height: 3 })
  for (const x of [-w, w]) {
    for (const z of [-l, 0, l]) p.box(x, 1, z, x, h, z, beam)
    p.box(x, h, -l, x, h, l, accent)
    const direction = Math.sign(x)
    p.box(x - direction, 1, -l + 1, x - direction, 1, l - 1, wood)
    p.box(x, h + 1, -l, x - direction, h + 1, l, roof ?? accent)
    p.cell(x - direction, 2, -l + 2, furnishing)
    p.lantern(x - direction, 2, l - 2)
  }
  p.box(passage, 1, -l, passage + 1, 2, -l, Block.Air)
  p.box(passage, 1, l, passage + 1, 2, l, Block.Air)
  approach(p, l + 1, 0, passage)
}

/** Wind-screened expedition camp, with a walk-in canvas tent and a service court. */
export function camp(p: IslandPrefab, { accent, furnishing }: RegionalMaterials) {
  const { width: w, length: l, palette: { stone } } = p
  const layout = p.appearance('Lageraufbau', ['Leeseite links', 'Leeseite rechts', 'Offener Vorhof'])
  const x = layout === 'Leeseite links' ? -w : w
  const back = layout === 'Offener Vorhof' ? -l + 1 : -l
  p.foundation(w, l, stone, -1)
  p.box(-w, 0, -l, w, 0, l, stone)
  p.place(tent, [0, 0, back + 1], { halfWidth: w - 1, halfLength: 2, ochre: layout !== 'Leeseite links' })
  if (layout !== 'Offener Vorhof') p.box(x, 1, -l, x, 2, l - 1, stone)
  p.box(-w + 1, 0, l, w - 1, 0, l, accent)
  p.cell(x, 1, l, furnishing)
  p.lantern(-x, 1, l)
  approach(p, l + 1)
}
