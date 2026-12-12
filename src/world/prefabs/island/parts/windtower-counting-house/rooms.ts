import { Block as B, Item } from '../../../../block-ids'
import { HOUSE, TOWER, UPPER, type HouseFrame } from './plan'
import { PIER } from './walls'

/** Furnish the sorting room under the tower, the store, the loggia, the entrance wing and the reception room. */
export function furnish(f: HouseFrame) {
  sortingRoom(f)
  store(f)
  loggia(f)
  entranceWing(f)
  receptionRoom(f)
}

/** Copper grilles are the sieves: pearls lie on them beside the scales, and the stools face the light of the court. */
function sortingRoom(f: HouseFrame) {
  const bench = -7
  f.box(bench, 1, -3, bench, 1, 2, B.Marble)
  for (const z of [-3, -1, 2]) f.cell(bench, 1, z, B.CopperGrille)
  for (const z of [-3, 2]) f.cell(bench, 2, z, B.DriftPearl)
  for (const z of [-2, 1]) f.cell(bench, 2, z, B.PearlShell)
  f.cell(bench, 2, 0, B.MarketScale)
  for (const z of [-3, -1, 1]) f.cell(bench - 1, 1, z, B.WickerStool)
  for (const z of [-3, 3]) f.cell(-6, HOUSE.roof - 2, z, B.HangingLantern)
  f.cell(-8, 1, 4, B.CeramicJug)
  f.workspot('study', -6, 0, [bench, 0], 1)
  // The guild's account hangs at the foot of the shaft, where the draught keeps it dry.
  const { x, z } = TOWER
  f.box(x - 1, 1, z - 1, x + 1, 1, z - 1, B.Marble)
  f.cell(x, 2, z - 1, B.ScrollCase)
  f.cell(x - 1, 2, z - 1, B.PearlShell)
}

function store(f: HouseFrame) {
  for (const z of [-4, -1, 0, 1, 4]) f.box(8, 1, z, 8, z === 0 ? 1 : 2, z, B.FreightCrate)
  for (const z of [-3, 2]) f.cell(8, 1, z, B.CeramicJug)
  f.cell(7, 1, 4, B.FreightCrate)
  f.cell(7, 1, -4, B.RopeCoil)
  f.box(5, 2, 4, 6, 3, 4, f.pane(B.DryingNet, 'x'))
  for (const z of [-3, 3]) f.cell(6, HOUSE.roof - 2, z, B.HangingLantern)
  f.workspot('stock', 7, -1, [8, -1], 1)
}

/** Bargains are struck in the loggia, on the bench beside the flight that climbs to the roof. */
function loggia(f: HouseFrame) {
  const back = -HOUSE.z + 1
  f.box(-4, 1, back, 1, 1, back, B.UpholsteredBench)
  f.box(-4, 1, back + 1, 1, 1, back + 1, B.RedCarpet)
  f.cell(-2, 1, back + 1, B.DiningTable)
  f.cell(2, 1, back, B.CeramicJug)
  f.cell(-2, HOUSE.roof - 2, -6, B.HangingLantern)
  f.cell(2, HOUSE.roof - 2, -6, B.HangingLantern)
  roofStairs(f, back)
}

function roofStairs(f: HouseFrame, back: number) {
  const { roof } = HOUSE
  for (let y = 1; y <= roof; y++) {
    const x = y + 2
    f.box(x, y + 1, back, x, y + 3, back + 1, B.Air)
    if (y > 1) f.box(x, 1, back, x, y - 1, back + 1, PIER)
    f.box(x, y, back, x, y, back + 1, f.facing(B.MarbleStairs, 3))
  }
  f.box(3, roof + 1, back, 3, roof + 1, back + 2, B.CopperFence)
  f.box(4, roof + 1, back + 2, 6, roof + 1, back + 2, B.CopperFence)
}

function entranceWing(f: HouseFrame) {
  const front = HOUSE.z - 1
  for (const s of [-1, 1]) {
    f.box(s * 4, 1, front, s * 8, 1, front, B.UpholsteredBench)
    f.box(s * 4, 1, front - 1, s * 7, 1, front - 1, B.RedCarpet)
    f.cell(s * 3, 1, front - 3, B.CeramicJug)
    f.cell(s * 5, HOUSE.roof - 2, front - 1, B.HangingLantern)
  }
  f.cell(-4, 1, front - 3, B.ScrollCase)
  f.cell(4, 1, front - 3, B.FreightCrate)
}

function receptionRoom(f: HouseFrame) {
  const y = HOUSE.roof + 1, back = UPPER.z0 + 1, front = UPPER.z1 - 1, end = UPPER.x - 1
  f.box(-end + 1, y, front, end, y, front, B.UpholsteredBench)
  f.box(-end + 1, y, back, 1, y, back, B.UpholsteredBench)
  f.box(-4, y, back + 1, 4, y, front - 1, B.RedCarpet)
  for (const x of [-2, 2]) f.cell(x, y, front - 1, B.DiningTable)
  f.cell(-2, y + 1, front - 1, B.PlaceSetting)
  f.cell(3, y, back, B.CeramicJug)
  for (const x of [-3, 3]) f.cell(x, UPPER.roof - 1, back + 1, B.HangingLantern)
  f.cell(-end, y, back, B.ScrollCase)
  f.cell(-end, y, front, B.FreightCrate)
  f.p.treasure(...f.at(-end, y, back + 1), [{ id: Item.BrinePearl, count: 4 }, { id: Item.SilverIngot, count: 2 }, { id: Item.Opal, count: 1 }])
}
