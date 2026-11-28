import { Block } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import { counter, seat, table } from '../toolkit/furniture'
import { approach, regionalRoof, type RegionalMaterials } from './fittings'

/** Habitable ridge or woodland refuge, with usable entrance, windows and a work corner. */
export function refuge(p: IslandPrefab, { accent, furnishing, roof }: RegionalMaterials) {
  const { width: w, length: l, height: h, palette: { stone, wood, beam } } = p
  const shape = p.appearance('Dachform', ['Steilgiebel', 'Flachgiebel', 'Giebel mit Vordach'])
  const rise = shape === 'Steilgiebel' ? .96 : .54
  const porch = Number(shape === 'Giebel mit Vordach')
  const footings = [-w, 0, w]
  for (const x of footings) for (const z of [-l, 0, l]) {
    p.post(x, -1, z, stone)
    if (x && z) {
      p.post(x - Math.sign(x), -2, z, stone)
      p.post(x, -2, z - Math.sign(z), stone)
      p.cell(x, -1, z, accent)
    }
  }
  p.box(-w, -1, -l, w, -1, -l, beam)
  p.box(-w, -1, l, w, -1, l, beam)
  p.box(-w, 0, -l, w, 0, l, wood)
  for (const x of [-w, w]) {
    p.box(x, 1, -l, x, h - 1, l, stone)
    const window = Block.OakWindow + (p.rotation + 1) % 2
    p.box(x, 2, -1, x, 3, 0, window)
    p.box(x, 1, -l, x, h - 1, -l, beam)
    p.box(x, 1, l, x, h - 1, l, beam)
    if (porch) p.post(x, h - 1, l + 1, beam)
  }
  for (const z of [-l, l]) {
    p.box(-w + 1, 1, z, w - 1, h - 1, z, wood)
    for (let x = -w; x <= w; x++) {
      p.box(x, h, z, x, h + Math.floor((w - Math.abs(x)) * rise), z, wood)
    }
    p.box(-w, h - 1, z, w, h - 1, z, accent)
  }
  p.box(0, 1, l, 1, 3, l, Block.Air)
  p.place(regionalRoof, [0, 0, porch], { width: w, length: l + 1, eaves: h, rise, tile: roof ?? accent })
  if (p.appearance('Innenraum', ['Werkraum', 'Vorrat']) === 'Werkraum') {
    p.place(table, [w - 2, 1, 1 - l], { kind: 'work', length: 2 })
  } else {
    p.cell(w - 1, 1, 1 - l, Block.FreightCrate)
  }
  p.bed(1 - w, 1, -1, 0)
  p.place(counter, [w - 2, 1, l - 2], { length: 2, finish: 'inn', object: 'jug' })
  p.workspot('sweep', w - 2, 0, [w - 1, 1 - l], 1)
  p.cell(-w + 1, 1, -l + 1, furnishing)
  p.place(seat, [w - 1, 1, l - 1], { finish: 'wood' })
  p.box(0, 2, 1 - l, 1, 2, 1 - l, wood)
  p.cell(0, 3, 1 - l, Block.CeramicJug)
  p.lantern(1, 3, 1 - l)
  p.box(-1, 0, -1, 1, 0, 1, Block.LarchParquet)
  approach(p, l + 1)
}
