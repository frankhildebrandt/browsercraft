import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { BAKERY, DOOR, HOUSE, RIBBED, STOREY, beamFloor, doorway, shell, slit, type Finish } from './plan'

/** The two-storey living wing over a vaulted store, with a flat roof behind a washed parapet. */
export function livingWing(p: PrefabBuilder, finish: Finish) {
  const { x0, x1, z0, z1 } = HOUSE
  const roof = 2 * STOREY
  shell(p, finish, [x0, z0, x1, z1], 0, roof)
  for (const floor of [0, STOREY]) p.box(x0 + 1, floor + 1, z0 + 1, x1 - 1, floor + STOREY - 1, z1 - 1, B.Air)
  p.box(x0 + 1, 0, z0 + 1, x1 - 1, 0, z1 - 1, B.TuffBricks)
  for (const y of [STOREY, roof]) beamFloor(p, x0 + 1, z0 + 1, x1 - 1, z1 - 1, y)
  // The tower closes the east side of the roof.
  for (const z of [z0, z1]) p.box(x0, roof + 1, z, x1, roof + 1, z, finish.wash)
  p.box(x0, roof + 1, z0, x0, roof + 1, z1, finish.wash)
  for (const floor of [0, STOREY]) corbels(p, floor + STOREY - 1)
  for (const x of [-6, 1]) for (const y of [2, STOREY + 2]) slit(p, finish, x, y, z0, 'x')
  slit(p, finish, 1, STOREY + 2, z1, 'x')
  slit(p, finish, x0, STOREY + 2, -7, 'z')
  doorway(p, DOOR, 1, z1)
  doorway(p, DOOR, STOREY + 1, z1)
  store(p)
  livingRoom(p, STOREY + 1)
}

/** Every course steps inwards under a ceiling until a single beam closes the gap; cross arches carry the beams. */
function corbels(p: PrefabBuilder, y: number) {
  const { x0, x1, z0, z1 } = HOUSE
  for (const z of [z0 + 1, z1 - 1]) p.box(x0 + 1, y, z, x1 - 1, y, z, B.BasaltHalf + 1)
  if (y > STOREY) return
  for (const x of [-5, 1]) {
    p.box(x, y, z0 + 1, x, y, z1 - 1, B.BasaltBricks)
    for (const z of [z0 + 1, z1 - 1]) p.box(x, 1, z, x, y - 1, z, B.BasaltBricks)
  }
}

/** Goods wait between the arches: crates and jugs on one side, hay and rope for the goats on the other. */
function store(p: PrefabBuilder) {
  const back = HOUSE.z0 + 1, front = HOUSE.z1 - 1
  p.box(-8, 1, back, -8, 2, back, B.FreightCrate)
  p.cell(-7, 1, back, B.FreightCrate)
  p.cell(-8, 1, back + 1, B.FreightCrate)
  p.cell(-8, 1, front, B.HayBale)
  p.cell(-7, 1, front, B.HayBale)
  p.cell(-8, 2, front, B.HayBale)
  for (const x of [-4, -3]) p.cell(x, 1, back, B.CeramicJug)
  p.cell(0, 1, back, B.RopeCoil)
  p.cell(-1, 1, back, B.SteamerTrunk)
  p.cell(2, 1, front, B.FreightCrate)
  for (const x of [-7, -2]) p.cell(x, STOREY - 1, -7, B.HangingLantern)
  p.workspot('stock', -7, back + 1, [-7, back], 1)
}

/** One long room with beds at the warm bakery end, a table in the middle and a bench under the court window. */
function livingRoom(p: PrefabBuilder, y: number) {
  const back = HOUSE.z0 + 1, front = HOUSE.z1 - 1
  p.bed(-7, y, back, 1)
  p.bed(-7, y, front, 1)
  p.cell(-8, y, -7, B.Bookcase)
  p.box(-5, y, -8, -5, y, -7, B.RedCarpet)
  p.box(-1, y, -8, 1, y, -8, B.RedCarpet)
  p.cell(0, y, back, B.DiningTable)
  p.cell(0, y + 1, back, B.CeramicJug)
  for (const x of [-1, 1]) p.cell(x, y, back, B.WoodenSeat)
  p.box(0, y, front, 2, y, front, B.UpholsteredBench)
  for (const x of [-5, 0]) p.cell(x, y + STOREY - 2, -7, B.HangingLantern)
}

/** The low bakery on the court's west side. Its roof is the terrace between the two cantilevered stairs. */
export function bakery(p: PrefabBuilder, finish: Finish) {
  const { x0, x1, z0, z1 } = BAKERY
  shell(p, finish, [x0, z0, x1, z1], 0, STOREY)
  // The shared wall stays whole up to the house roof.
  shell(p, finish, [HOUSE.x0, HOUSE.z1, x1, HOUSE.z1], STOREY + 1, 2 * STOREY)
  p.box(x0 + 1, 1, z0 + 1, x1 - 1, STOREY - 1, z1 - 1, B.Air)
  p.box(x0 + 1, 0, z0 + 1, x1 - 1, 0, z1 - 1, B.TuffBricks)
  beamFloor(p, x0 + 1, z0 + 1, x1 - 1, z1 - 1, STOREY)
  for (const x of [x0 + 1, x1 - 1]) p.box(x, STOREY - 1, z0 + 1, x, STOREY - 1, z1 - 1, B.BasaltHalf + 1)
  p.box(x0, STOREY + 1, z0 + 1, x0, STOREY + 1, z1, finish.wash)
  p.box(x0, STOREY + 1, z1, x1, STOREY + 1, z1, finish.wash)
  p.box(x1, STOREY + 1, z0 + 2, x1, STOREY + 1, z1, finish.wash)
  doorway(p, x1, 1, 0)
  slit(p, finish, x0, 2, 1, 'z')
  // Two ovens in the back wall, the half baking stone between them and the dough table opposite.
  for (const x of [-8, -6]) p.cell(x, 1, z0 + 1, B.Furnace)
  p.cell(-7, 1, z0 + 1, B.BasaltHalf)
  p.box(-8, 2, z0 + 1, -6, 2, z0 + 1, RIBBED)
  p.box(-8, 1, -1, -8, 1, 0, B.DiningTable)
  p.cell(-8, 2, -1, B.WindgrainLoaf)
  p.cell(-8, 2, 0, B.CeramicJug)
  p.cell(-8, 1, 2, B.Millstone)
  p.box(-6, 1, z1 - 1, -5, 1, z1 - 1, B.FreightCrate)
  p.cell(-8, 1, z1 - 1, B.SplitFirewood + p.rotation % 2)
  p.cell(-7, STOREY - 1, 0, B.HangingLantern)
  p.workspot('stoke', -6, z0 + 2, [-6, z0 + 1], 1)
}

/**
 * Two flights of single steps grow out of the house front without any support below: one from the court to the upper
 * door, the other turning back from the terrace to the roof. The wall behind them is washed, so the black steps stand out.
 */
export function corbelStairs(p: PrefabBuilder, { wash }: Finish) {
  const lane = HOUSE.z1 + 1, wall = HOUSE.z1
  const flights = [{ foot: DOOR + 5, run: -1, y: 1, climb: 1 }, { foot: BAKERY.x0 + 1, run: 1, y: STOREY + 1, climb: 3 }]
  for (const { foot, run, y, climb } of flights) for (let step = 0; step < STOREY; step++) {
    const x = foot + step * run
    // The terrace leaves no room in front of the second flight, so its first step is entered from the side.
    const bearing = step === 0 && climb === 3 ? 2 : climb
    p.cell(x, y + step, lane, B.BasaltStairs + (p.rotation + bearing) % 4)
    p.box(x, y + step + 1, lane, x, y + step + 3, lane, B.Air)
    p.box(x, y + step, wall, x, y + step + 1, wall, wash)
  }
  p.box(BAKERY.x1 + 1, STOREY, lane, DOOR, STOREY, lane, B.BasaltHalf + 1)
  // The upper flight ends at a gap in the parapet.
  p.cell(BAKERY.x1, 2 * STOREY + 1, wall, B.Air)
}
