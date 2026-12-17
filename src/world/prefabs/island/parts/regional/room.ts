import { Block } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import { bookcase, counter, diningSet, seat, table } from '../toolkit/furniture'

/** Face the beds and benches into the room, leaving the central aisle and the sweeping spot free. */
export function furnish(p: IslandPrefab, furnishing: number) {
  const { width: w, length: l, height: h, palette: { beam } } = p
  const workshop = p.appearance('Innenraum', ['Werkraum', 'Vorrat']) === 'Werkraum'
  const back = 1 - l
  if (workshop) {
    p.place(table, [w - 2, 1, back], { kind: 'work', length: 2 })
    p.cell(w - 1, 2, back, Block.MarketScale)
  } else {
    p.box(w - 1, 1, back, w - 1, 2, back, Block.FreightCrate)
    p.cell(w - 1, 1, back + 1, Block.FreightCrate)
  }
  p.workspot('sweep', w - 2, 0, [w - 1, back], 1)
  p.bed(1 - w, 1, -1, 0)
  p.box(-1, 0, -1, 1, 0, 1, Block.LarchParquet)
  p.box(2 - w, 1, 0, -1, 1, 0, workshop ? Block.RedCarpet : Block.BlueCarpet)

  const shelf = w === 3 ? -1 : 0
  p.place(bookcase, [shelf, 1, back], { width: 2, height: 1 })
  p.box(shelf, 2, back, shelf + 1, 2, back, workshop ? Block.WoodPaneling : Block.Bookcase)
  p.cell(shelf, 3, back, Block.CeramicJug)
  p.lantern(shelf + 1, 3, back)
  p.cell(1 - w, 1, back, furnishing)
  if (furnishing === Block.Bookcase) p.box(1 - w, 2, back, 1 - w, 3, back, Block.Bookcase)
  if (furnishing === Block.FreightCrate) p.cell(1 - w, 2, back, Block.WindgrainLoaf)
  if (furnishing === Block.DiningTable) p.cell(1 - w, 2, back, Block.CeramicJug)

  const x = 2 - w, z = l - 2
  p.place(diningSet, [x, 1, z], { finish: 'padded', paired: w > 3 }, 2)
  p.cell(x, 2, z, workshop ? Block.PlaceSetting : Block.WindgrainLoaf)
  p.box(1 - w, h - 1, z, w - 1, h - 1, z, beam)
  if (h >= 5) p.cell(x, h - 2, z, Block.HangingLantern)
  p.place(counter, [w - 2, 1, z], { length: 2, finish: 'inn', object: 'jug' })
  p.place(seat, [w - 1, 1, l - 1], { finish: 'wood' })
}
