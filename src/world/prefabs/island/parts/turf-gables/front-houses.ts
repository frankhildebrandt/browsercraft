import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { FRONT, hollow, woodenGable } from './mound'

const last = FRONT.facade - 1
const [smithy, guests, hall, study, store] = FRONT.axes
/** Rooms behind the five gables, from the smithy at the left end to the store at the right. */
const rooms = [
  { axis: smithy, floor: B.GardenPaving, opening: 'door' }, { axis: guests, floor: B.BirchParquet, opening: 'window' },
  { axis: hall, floor: B.GardenPaving, opening: 'door' }, { axis: study, floor: B.BirchParquet, opening: 'window' },
  { axis: store, floor: B.BirchBoards, opening: 'door' },
] as const

/** Five houses side by side turn their wooden gables to the yard. The two parlours open off the hall between them. */
export function frontHouses(p: PrefabBuilder, { boards }: { boards: number }) {
  for (const { axis, floor, opening } of rooms) {
    hollow(p, { x0: axis - 2, x1: axis + 2, z0: FRONT.back, z1: last, floor, lining: B.BirchBoards })
    p.place(woodenGable, [axis, 0, FRONT.facade], { boards, opening })
    // A birch frame at each end carries the roof; the sods only lean against it.
    for (const z of [FRONT.back, last]) {
      for (const x of [axis - 2, axis + 2]) p.box(x, 1, z, x, 3, z, B.BirchLog)
    }
    p.cell(axis, 5, FRONT.back + 2, B.HangingLantern)
  }
  // Boards line the hall and the two parlours.
  p.box(-2, 1, FRONT.back - 1, 2, 4, FRONT.back - 1, B.BirchBoards)
  p.cell(0, 5, FRONT.back - 1, B.BirchBoards)
  for (const side of [-1, 1]) {
    for (const x of [3, 9]) p.box(side * x, 1, FRONT.back, side * x, 3, last, B.BirchBoards)
    p.box(side * 3, 1, FRONT.back + 2, side * 3, 2, FRONT.back + 2, B.Air)
    p.cell(side * 3, 0, FRONT.back + 2, B.BirchParquet)
  }
  furnishSmithy(p)
  furnishGuests(p)
  furnishStudy(p)
  furnishStore(p)
  for (const x of [-1, 1]) p.cell(x, 1, last, B.UpholsteredBench)
  p.cell(2, 1, FRONT.back + 1, B.WickerBlock)
}

function furnishSmithy(p: PrefabBuilder) {
  const z = FRONT.back
  p.cell(smithy, 1, z, B.Furnace)
  for (const x of [smithy - 1, smithy + 1]) p.box(x, 1, z, x, 2, z, B.CutStone)
  p.cell(smithy, 2, z, B.CutStone)
  p.cell(smithy - 2, 1, z + 1, B.Coal)
  p.cell(smithy, 1, z + 2, B.CutStone)
  p.cell(smithy + 2, 1, z + 2, B.Bench)
  p.cell(smithy + 2, 1, z + 3, B.FreightCrate)
}

function furnishGuests(p: PrefabBuilder) {
  for (const z of [FRONT.back + 1, last]) p.bed(guests - 1, 1, z, 1)
  p.cell(guests - 2, 1, FRONT.back + 3, B.CeramicJug)
  p.box(guests, 1, FRONT.back + 2, guests, 1, last - 1, B.MossCarpet)
}

/** Strips of birch bark dry on a line above the writing table. */
function furnishStudy(p: PrefabBuilder) {
  p.box(study - 1, 1, FRONT.back, study + 1, 2, FRONT.back, B.Bookcase)
  p.cell(study + 1, 1, last - 1, B.DiningTable)
  p.cell(study + 1, 1, last - 2, B.DiningTable)
  p.cell(study, 1, last - 1, B.WoodenSeat)
  p.box(study - 2, 4, last - 3, study + 2, 4, last - 3, B.BirchLog)
  p.box(study - 1, 3, last - 3, study + 1, 3, last - 3, B.DryingNet + p.rotation % 2)
}

function furnishStore(p: PrefabBuilder) {
  const z = FRONT.back
  p.box(store - 1, 1, z, store + 1, 2, z, B.HayBale)
  p.cell(store, 3, z, B.HayBale)
  for (const dz of [1, 2]) p.cell(store + 2, 1, z + dz, B.SplitFirewood + (p.rotation + 1) % 2)
  p.cell(store + 2, 2, z + 1, B.SplitFirewood + (p.rotation + 1) % 2)
  p.cell(store - 2, 1, z + 1, B.FreightCrate)
  p.cell(store - 2, 1, z + 2, B.WickerBlock)
}
