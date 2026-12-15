import { Block as B, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { FRONT, hollow, PARLOUR, WING, woodenGable } from './mound'

/** The passage, the two rooms beside it and the parlour at its end, where the household sleeps and eats. */
export function backRooms(p: PrefabBuilder, { boards, door }: { boards: number; door: -1 | 1 }) {
  passage(p)
  kitchen(p, -WING.axis)
  larder(p, WING.axis)
  parlour(p)
  for (const side of [-1, 1] as const) {
    p.place(woodenGable, [side * PARLOUR.gable, 0, PARLOUR.axis], { boards, opening: side === door ? 'door' : 'window' }, side < 0 ? 1 : 3)
    if (side === door) p.place(backSteps, [side * (PARLOUR.gable + 1), 0, PARLOUR.axis], {}, side < 0 ? 1 : 3)
  }
}

/** One block wide and three high between bare sods, held by a birch frame every third block. */
function passage(p: PrefabBuilder) {
  const from = PARLOUR.axis + PARLOUR.half + 1, to = FRONT.back - 1
  p.box(0, 0, from, 0, 0, to, B.GardenPaving)
  p.box(0, 1, from, 0, 3, to, B.Air)
  p.box(0, 4, from, 0, 4, to, B.BirchBoards)
  for (let z = from; z <= to; z += 4) {
    for (const x of [-1, 1]) p.box(x, 1, z, x, 3, z, B.BirchLog)
    p.cell(0, 4, z, B.BirchLog)
  }
  for (const z of [from + 2, to - 2]) p.cell(0, 3, z, B.HangingLantern)
}

/** A room beside the passage. Its door faces the one across. */
function sideRoom(p: PrefabBuilder, axis: number, finish: { floor: number; lining: number }) {
  hollow(p, { x0: axis - 2, x1: axis + 2, z0: WING.back, z1: WING.front, ...finish })
  p.box(Math.sign(axis), 1, -3, Math.sign(axis), 2, -3, B.Air)
  p.cell(Math.sign(axis), 0, -3, B.GardenPaving)
}

/** The open fire burns under a smoke hole, and the boards around it are black with soot. */
function kitchen(p: PrefabBuilder, axis: number) {
  sideRoom(p, axis, { floor: B.GardenPaving, lining: B.TarredTimber })
  for (const z of [WING.back - 1, WING.front + 1]) p.box(axis - 2, 1, z, axis + 2, 3, z, B.TarredTimber)
  const z = WING.back + 1
  p.cell(axis, 0, z, B.CutStone)
  p.cell(axis, 1, z, B.Campfire)
  for (const x of [axis - 1, axis + 1]) p.cell(x, 1, z, B.CutStone)
  p.box(axis - 1, 1, z - 1, axis + 1, 2, z - 1, B.CutStone)
  p.box(axis - 1, 6, z - 1, axis + 1, 9, z + 1, B.CutStone)
  p.box(axis, 5, z, axis, 9, z, B.Air)
  p.workspot('stoke', axis, z + 1, [axis, z], 1)
  p.cell(axis - 2, 1, WING.front, B.SplitFirewood + p.rotation % 2)
  p.cell(axis - 1, 1, WING.front, B.DiningTable)
  p.cell(axis - 1, 2, WING.front, B.CeramicJug)
  p.cell(axis, 1, WING.front, B.DiningTable)
  p.cell(axis + 2, 1, WING.front, B.CeramicJug)
  for (const side of [-1, 1]) p.cell(axis + side, 4, WING.front - 1, B.HangingLantern)
}

function larder(p: PrefabBuilder, axis: number) {
  sideRoom(p, axis, { floor: B.BirchBoards, lining: B.BirchBoards })
  for (const z of [WING.back, WING.front]) {
    p.box(axis - 1, 1, z, axis + 2, 1, z, B.FreightCrate)
    p.cell(axis + 2, 2, z, B.WickerBlock)
    p.cell(axis, 2, z, B.CeramicJug)
  }
  p.cell(axis + 2, 1, -3, B.HayBale)
  p.workspot('stock', axis + 1, -3, [axis + 1, WING.front], 1)
  p.cell(axis, 5, -3, B.HangingLantern)
}

/** Six beds along the panelled walls, with the aisle between them. The midwife's chest stands by the last one. */
function parlour(p: PrefabBuilder) {
  const { axis, half, gable } = PARLOUR
  hollow(p, { x0: 1 - gable, x1: gable - 1, z0: axis - half, z1: axis + half, floor: B.BirchParquet, lining: B.BirchBoards })
  for (const z of [axis - half - 1, axis + half + 1]) {
    p.box(1 - gable, 1, z, -1, 3, z, B.BirchBoards)
    p.box(1, 1, z, gable - 1, 3, z, B.BirchBoards)
  }
  p.box(0, 1, axis - half - 1, 0, 3, axis - half - 1, B.BirchBoards)
  for (const [x, z] of [[-5, -2], [-1, -2], [2, -2], [6, -2], [-5, 2], [6, 2]]) p.bed(x, 1, axis + z, 1)
  for (const x of [-3, 3]) {
    p.cell(x, 1, axis - half, B.WickerBlock)
    p.box(x, 5, axis, x, 5, axis, B.BirchLog)
    p.box(x, 4, axis - 1, x, 4, axis + 1, B.BirchLog)
    p.cell(x, 3, axis, B.HangingLantern)
    p.cell(x, 1, axis + half, B.DiningTable)
    p.cell(x, 2, axis + half, B.CeramicJug)
  }
  p.treasure(4, 1, axis + half, [{ id: B.CeramicJug, count: 1 }, { id: Item.OatCakes, count: 3 }, { id: Item.BerryLeather, count: 2 }, { id: Item.TinIngot, count: 2 }])
  p.workspot('sweep', 1, axis, [0, axis], 1)
}

/** Lead from the back door at local zero down to the ground, or stop on the sill where the hill is as high as the floor. */
function backSteps(p: PrefabBuilder) {
  for (let drop = 0; drop <= 8; drop++) {
    if (p.ground(0, drop) >= -drop) return
    for (const x of [-1, 0, 1]) p.post(x, -drop - 1, drop, B.LimestoneAshlar)
    p.box(-1, -drop, drop, 1, -drop, drop, B.LimestoneStairs + (p.rotation + 2) % 4)
    p.box(-1, 1 - drop, drop, 1, 3 - drop, drop, B.Air)
  }
}
