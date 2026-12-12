import { Block as B, Item } from '../../../../block-ids'
import type { LaneFrame } from './frame'
import { Bearing } from './frame'
import { paintedDoor, paintedWindow } from './fronts'
import { CHAMBERS, DEPTH, LANES, ROWS, type Chamber } from './plan'

/** Feet height in the two rows of chambers, and their first and last row inside the rock. */
const upper = { y: LANES.upper + 1, door: ROWS.upperFace + 1, back: ROWS.upperFace + DEPTH } as const
const lower = { y: LANES.lower + 1, door: ROWS.lowerFace + 1, back: ROWS.lowerFace + DEPTH } as const

/** Hollow out all six chambers. Draw the rock faces afterwards, so their doors cut into finished rooms. */
export function chambers(f: LaneFrame) {
  watchRoom(f)
  chalkRoom(f)
  dovecote(f)
  bakery(f)
  cellar(f)
  boltRoom(f)
}

function hollow(f: LaneFrame, { west, east }: Chamber, { y, door, back }: typeof upper | typeof lower, floor: number) {
  f.box(west, y - 1, door, east, y - 1, back, floor)
  f.box(west, y, door, east, y + 2, back, B.Air)
}

/** The night watchman's room. He still paints windows on the wall that has nothing behind it. */
function watchRoom(f: LaneFrame) {
  const { west, east } = CHAMBERS.watch, { y, door, back } = upper
  hollow(f, CHAMBERS.watch, upper, B.CedarParquet)
  f.bed(east, y, door + 2, Bearing.uphill)
  f.cell(west, y, back, B.Furnace)
  f.cell(west, y, back - 1, B.SplitFirewood)
  f.cell(west, y, door + 2, B.DiningTable)
  f.cell(west, y + 1, door + 2, B.CopperLantern)
  f.cell(west + 1, y, door + 2, B.WoodenSeat)
  for (const x of [west + 1, west + 3]) paintedWindow(f, x, y + 1, back + 1)
}

/** The girl's room: limewashed walls with a painted door, a table for two and the chalk she works with. */
function chalkRoom(f: LaneFrame) {
  const { west, east } = CHAMBERS.chalk, { y, door, back } = upper
  hollow(f, CHAMBERS.chalk, upper, B.CedarParquet)
  f.box(west, y, back + 1, east, y + 2, back + 1, B.Limewash)
  for (const x of [west - 1, east + 1]) f.box(x, y, door, x, y + 2, back, B.Limewash)
  paintedDoor(f, 2, y, back + 1)
  f.cell(east, y, back - 1, B.Furnace)
  f.cell(west, y, back, B.Chalk)
  f.cell(west, y + 1, back, B.CeramicJug)
  f.cell(west, y, back - 1, B.Chalk)
  f.cell(2, y, 5, B.DiningTable)
  f.cell(2, y + 1, 5, B.CopperLantern)
  for (const x of [1, 3]) f.cell(x, y, 5, B.WoodenSeat)
  f.cell(2, y, 6, B.RedCarpet)
}

/** Nesting holes chequer the back wall and the rock face, where the pigeons fly in beside the door. */
function dovecote(f: LaneFrame) {
  const { west, east } = CHAMBERS.dovecote, { y, door, back } = upper
  hollow(f, CHAMBERS.dovecote, upper, B.WickerBlock)
  for (let x = west; x <= east; x++) for (let level = 0; level < 3; level++) {
    if ((x + level) % 2 === 0) f.cell(x, y + level, back + 1, B.Air)
  }
  for (const [x, level] of [[east, 0], [east - 1, 1], [east, 2]]) f.cell(x, y + level, door - 1, B.Air)
  f.cell(east, y, back, B.FreightCrate)
  f.cell(east, y, back - 1, B.HayBale)
  f.cell(west, y, back, B.CeramicJug)
  f.cell(8, y + 2, 5, B.HangingLantern)
  f.workspot('stock', east - 1, back - 1, [east, back], y)
}

/** A bread oven fills the back of the cave under the flue that comes up in the meadow. */
function bakery(f: LaneFrame) {
  const { west, east } = CHAMBERS.bakery, { y, door, back } = lower
  hollow(f, CHAMBERS.bakery, lower, B.CutStone)
  f.box(-4, y, back - 1, east, y + 2, back, B.Brick)
  f.cell(-3, y, back - 1, B.Campfire)
  f.cell(-3, y + 1, back - 1, B.Furnace)
  f.cell(west, y, back, B.SplitFirewood)
  f.cell(west, y, back - 1, B.SplitFirewood)
  f.box(east, y, door, east, y, door + 1, B.DiningTable)
  f.cell(east, y + 1, door, B.WindgrainLoaf)
  f.cell(east, y + 1, door + 1, B.WindgrainLoaf)
  f.cell(-4, y + 2, door + 1, B.HangingLantern)
  f.workspot('stoke', -3, back - 2, [-3, back - 1], y)
}

/** Cool storage between the bakery and the bolted room. */
function cellar(f: LaneFrame) {
  const { west, east } = CHAMBERS.cellar, { y, back } = lower
  hollow(f, CHAMBERS.cellar, lower, B.Chalk)
  for (const x of [west, west + 1]) f.cell(x, y, back, B.CeramicJug)
  f.cell(west, y, back - 1, B.CeramicJug)
  for (const x of [west, west + 2]) f.cell(x, y + 1, back + 1, B.Air)
  f.cell(west, y + 1, back + 1, B.CeramicJug)
  f.cell(west + 2, y + 1, back + 1, B.WindgrainLoaf)
  f.box(east, y, back - 1, east, y, back, B.FreightCrate)
  f.cell(east, y + 1, back, B.CeramicJug)
  f.cell(west + 1, y + 2, 1, B.HangingLantern)
}

/** The last room, where the digging hit ore. Its chest holds chalk and what came out of the wall. */
function boltRoom(f: LaneFrame) {
  const { west, east } = CHAMBERS.bolts, { y, door, back } = lower
  hollow(f, CHAMBERS.bolts, lower, B.Chalk)
  f.cell(west - 1, y + 1, back - 1, B.OpalOre)
  f.cell(west, y, back + 1, B.TinOre)
  f.cell(east, y + 1, back + 1, B.TinOre)
  f.box(11, y, back, 11, y + 2, back, B.Brick)
  f.cell(11, y, back, B.Furnace)
  f.cell(west, y, back, B.Chalk)
  f.cell(east, y, door + 1, B.DiningTable)
  f.cell(east, y + 1, door + 1, B.CopperLantern)
  f.cell(east, y, door + 2, B.WoodenSeat)
  f.treasure(east, y, back, [{ id: B.Chalk, count: 8 }, { id: Item.TinIngot, count: 2 },
    { id: Item.Opal, count: 1 }, { id: Item.OatCakes, count: 2 }])
}
