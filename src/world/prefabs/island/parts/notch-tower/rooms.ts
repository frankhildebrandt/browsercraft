import { Block as B, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { FLOORS, TOWER } from './shaft'

/**
 * A step of the joiner's work on every floor: chips and crates on the ground, the workshop, the chest store, her
 * chamber and, under the roof, the room where the chips of the chests that left are kept.
 */
export function furnishTower(p: PrefabBuilder) {
  const [store, workshop, chests, chamber, crown] = FLOORS.map(floor => floor + 1)
  for (const floor of FLOORS.slice(0, -1)) {
    for (const s of [-1, 1]) p.cell(s, floor + 3, s, B.HangingLantern)
  }
  chipStore(p, store)
  joinery(p, workshop)
  chestStore(p, chests)
  bedchamber(p, chamber)
  chipRoom(p, crown)
}

function chipStore(p: PrefabBuilder, y: number) {
  for (let z = -2; z <= 2; z++) p.cell(3, y, z, B.SplitFirewood + p.rotation % 2)
  p.box(-1, y, -3, 1, y, -3, B.FreightCrate)
  p.cell(0, y + 1, -3, B.FreightCrate)
  p.cell(3, y, -3, B.HayBale)
  p.cell(2, y, -3, B.HayBale)
}

function joinery(p: PrefabBuilder, y: number) {
  p.cell(3, y, -1, B.Bench)
  p.box(3, y, 0, 3, y, 1, B.DiningTable)
  p.cell(3, y, 2, B.Bench)
  p.cell(1, y, 3, B.SteamerTrunk)
  p.box(-1, y, 3, 0, y, 3, B.TimberCourseHalf + 2)
  p.cell(-2, y, 3, B.TimberCourseHalf)
  p.workspot('hammer', 2, 0, [3, 0], y)
}

function chestStore(p: PrefabBuilder, y: number) {
  for (let x = -2; x <= 2; x++) p.cell(x, y, 3, B.SteamerTrunk)
  p.cell(-3, y, 1, B.SteamerTrunk)
  p.box(-3, y, -1, -3, y + 1, -1, B.Bookcase)
  p.cell(-3, y, 0, B.DiningTable)
  p.workspot('stock', 1, 2, [1, 3], y)
}

function bedchamber(p: PrefabBuilder, y: number) {
  p.bed(-3, y, 0, 0)
  p.cell(-3, y, -1, B.DiningTable)
  p.cell(-3, y + 1, -1, B.CeramicJug)
  p.box(-2, y, 0, -1, y, 1, B.BlueCarpet)
  p.cell(-1, y, -3, B.SteamerTrunk)
  p.cell(0, y, -3, B.Bookcase)
  p.cell(1, y, -3, B.UpholsteredBench)
}

function chipRoom(p: PrefabBuilder, y: number) {
  p.treasure(2, y, -3, [
    { id: Item.SilverIngot, count: 3 }, { id: Item.Sapphire, count: 1 }, { id: p.palette.food.item, count: 4 },
  ])
  for (const x of [-3, 3]) {
    p.box(x, y, -3, x, y + 1, -3, B.ScrollCase)
    p.cell(x, y, -2, B.ScrollCase)
  }
  p.cell(0, y + 1, 0, B.ScrollCase)
  p.cell(-2, y, -3, B.DiningTable)
  p.cell(-2, y, -2, B.WoodenSeat)
  for (const z of [-2, 2]) p.box(-TOWER.wall, TOWER.eave, z, TOWER.wall, TOWER.eave, z, B.CedarLog)
  for (const [x, z] of [[-2, -2], [2, -2], [0, 2]]) p.cell(x, TOWER.eave - 1, z, B.HangingLantern)
  p.workspot('watch', 0, -TOWER.wall - 1, [0, -TOWER.wall - 5], y)
}
