import { Block } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import { approach, type RegionalMaterials } from './fittings'

/** Canopy crossing with two landings and a seed-selected observation bay. */
export function span(p: IslandPrefab, { accent, furnishing, roof }: RegionalMaterials) {
  const { length: l, height: h, palette: { stone, wood, beam } } = p
  const plan = p.appearance('Brückenlauf', ['Gerade', 'Bucht links', 'Bucht rechts'])
  const bay = plan === 'Bucht links' ? -1 : plan === 'Bucht rechts' ? 1 : 0
  const lane = [-1, 0, 1]
  for (const z of [-l, 0, l]) {
    for (const x of [-2, 2]) {
      p.post(x, h, z, beam)
      p.post(x + Math.sign(x), h - 2, z, stone)
    }
  }
  p.box(-2, h, -l, 2, h, l, wood)
  for (const x of [-2, 2]) p.box(x, h + 1, -l, x, h + 1, l, Block.RedwoodFence)
  if (bay) {
    p.post(bay * 4, h, 0, beam)
    p.box(bay * 2, h, -2, bay * 4, h, 2, accent)
    p.box(bay * 2, h + 1, -1, bay * 2, h + 1, 1, Block.Air)
    p.box(bay * 4, h + 1, -2, bay * 4, h + 1, 2, Block.RedwoodFence)
    p.cell(bay * 3, h + 1, -2, furnishing)
    p.lantern(bay * 3, h + 1, 2)
  }
  for (const z of [-l, l]) {
    for (const x of [-2, 2]) p.box(x, h + 1, z, x, h + 3, z, beam)
    p.box(-2, h + 4, z, 2, h + 4, z, roof ?? accent)
    for (const x of lane) p.cell(x, h, z, accent)
  }
  p.box(-2, 1, -l, -2, h + 1, -l, beam)
  const ladder = Block.RedwoodLadder + (p.rotation + 1) % 4
  p.cell(-1, h, -l, Block.Air)
  p.box(-1, 1, -l, -1, h, -l, ladder)
  p.post(-1, 0, -l, accent)
  approach(p, l + 1, h)
}
