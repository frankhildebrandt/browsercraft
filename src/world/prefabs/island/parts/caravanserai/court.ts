import { Block } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import { masonryWall } from '../masonry-wall'
import { approach } from '../regional/fittings'
import type { CaravanseraiPlan } from './plan'

export function caravanseraiCourt(p: IslandPrefab, { gate, height, trim, courtyard, condition }: CaravanseraiPlan) {
  const { width: w, length: l, palette: { stone, wood, beam } } = p
  const court = w - 6
  p.foundation(w, l, stone, -1)
  p.box(-w, 0, -l, w, 0, l, stone)
  p.box(-court, 0, -l + 1, court, 0, l - 1, Block.Terrazzo)
  for (const x of [-court, court]) {
    p.box(x, 0, -l + 1, x, 0, l - 1, trim)
    for (let z = -l + 2; z < l - 1; z += 3) {
      p.cell(x, 0, z, Block.GlazedTerracotta)
      p.cell(x - Math.sign(x), 0, z, Block.OchreTile)
    }
  }

  const wall = { halfSpan: w, height, stone, plinth: stone, cornice: trim }
  for (const z of [-l, l]) p.place(masonryWall, [0, 1, z], wall)
  p.box(gate - 3, 1, l, gate + 3, height + 2, l + 1, stone)
  p.box(gate - 1, 1, l, gate + 1, 3, l + 1, Block.Air)
  p.box(gate, 4, l, gate, 4, l + 1, Block.Air)
  p.box(gate - 3, height + 1, l + 2, gate + 3, height + 1, l + 2, trim)
  for (const x of [gate - 3, gate + 3]) {
    p.box(x, 1, l + 1, x, height, l + 2, trim)
    p.cell(x, height + 3, l + 1, Block.GlazedTerracotta)
  }
  p.cell(gate, height + 2, l + 1, Block.CarvedKeystone)
  for (const x of [gate - 2, gate + 2]) {
    p.post(x, 1, l + 2, stone)
    p.lantern(x, 2, l + 2)
  }
  for (const z of [l + 1, l + 2]) for (let x = gate - 1; x <= gate + 1; x++) p.post(x, 0, z, stone)
  approach(p, l + 3, -1, gate - 1)

  switch (courtyard) {
    case 'Brunnenhof':
      p.box(-1, 1, -1, 1, 1, 1, trim)
      p.cell(0, 1, 0, Block.Water)
      p.cell(-1, 2, -1, Block.CeramicJug)
      break
    case 'Warenhof':
      for (const x of [-2, 2]) for (const z of [-1, 1]) p.box(x, 1, z, x, 4, z, beam)
      p.box(-2, 4, -1, 2, 4, 1, condition === 'Aufgegeben' ? Block.BambooSlats : Block.CanvasOchre)
      for (const z of [-1, 1]) for (const x of [-1, 1]) p.cell(x, 4, z, Block.CanvasLinen)
      p.box(-1, 1, -1, 1, 1, -1, wood)
      p.cell(-1, 2, -1, Block.CeramicJug)
      p.cell(2, 1, 0, Block.FreightCrate)
      break
    case 'Feuerhof':
      p.cell(0, 1, 0, Block.Campfire)
      p.cell(-1, 1, 0, Block.StoneHalf)
      p.cell(1, 1, 0, Block.StoneHalf)
      for (const x of [-2, 2]) p.cell(x, 1, 1, Block.WoodenSeat)
      break
  }
}
