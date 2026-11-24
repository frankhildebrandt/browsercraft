import shelf from '../../../../../blocks/definitions/doors/archive-shelf'
import { Block, Item } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import type { BuildingPlan } from '../building/plan'

/** Conceal the library's rear chambers behind a matching pair of shelf panels. */
export function hiddenArchive(p: IslandPrefab, { l, wall, trim }: BuildingPlan, { rooms, entry }: { rooms: number; entry: number }) {
  const screen = -l + 5
  const aisle = screen - 1
  const back = -l + 1
  p.box(-4, 1, back, 4, 3, aisle, Block.Air)
  p.box(-4, 4, back, 4, 4, aisle, trim)
  for (const x of [-4, 4]) p.box(x, 1, back, x, 4, screen, wall)
  p.box(-3, 1, screen, 3, 3, screen, Block.Bookcase)
  p.box(-3, 4, screen, 3, 4, screen, trim)
  p.box(entry, 1, screen + 1, entry, 2, screen + 2, Block.Air)
  const facing = (2 + p.rotation) % 4
  p.cell(entry, 1, screen, shelf.stateId(facing, false, false))
  p.cell(entry, 2, screen, shelf.stateId(facing, false, true))
  p.cell(entry, 3, screen, Block.BronzeMedallion)

  const partitions = rooms === 1 ? [] : rooms === 2 ? [entry === -2 ? 1 : -1] : [-1, 1]
  for (const x of partitions) p.box(x, 1, back, x, 3, aisle - 1, wall)
  p.box(-3, 1, back, -3, 2, back + 1, Block.Bookcase)
  p.cell(3, 1, back, Block.DiningTable)
  p.cell(3, 2, back, Block.CompassMosaic)
  for (const x of [-3, 3]) p.cell(x, 2, aisle, Block.CopperLantern)
  p.treasure(entry, 1, back, [{ id: Item.SilverIngot, count: 2 + Math.floor(p.roll(318) * 4) },
    { id: Block.CompassMosaic, count: 1 }, { id: Block.ArchiveShelf, count: 1 }])
}
