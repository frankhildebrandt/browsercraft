import { Block as B, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { pane, Side, turned } from '../../drawing/bearings'
import { line } from '../../drawing/line'
import { CABIN, FRONT } from './plan'

const { left, right, back, front, floor } = CABIN
/** Bottom step of the stair, which climbs along the front of the hall. */
const FOOT = left - floor

/** A glazed control room on crooked stilts. Its stair climbs along the hall to a door at the back. */
export function controlRoom(p: PrefabBuilder, sheet: number) {
  stilts(p)
  p.box(left, floor, back, right, floor, front, B.PineDeck)
  p.box(left, floor + 1, back, right, floor + 4, front, B.WhiteStrake)
  p.box(left + 1, floor + 1, back + 1, right - 1, floor + 3, front - 1, B.Air)
  p.box(left + 1, floor + 2, front, right - 1, floor + 3, front, pane(p, B.PromenadeWindow))
  for (const x of [left, right]) p.box(x, floor + 2, back + 2, x, floor + 3, front - 1, pane(p, B.PromenadeWindow, true))
  roof(p, sheet)
  stair(p)
  furnish(p)
}

function stilts(p: PrefabBuilder) {
  for (const x of [left, right]) for (const z of [back, front]) p.box(x, 1, z, x, floor - 1, z, B.TarredTimber)
  for (const at of line([left + 1, 1, front], [right - 1, floor - 1, front])) p.cell(...at, B.TarredTimber)
}

/** The roof slopes to the back and carries a red lamp for anyone coming home across the plain. */
function roof(p: PrefabBuilder, sheet: number) {
  p.box(left - 1, floor + 4, back, right + 1, floor + 4, front + 1, sheet)
  p.box(left - 1, floor + 5, back + 3, right + 1, floor + 5, front + 1, sheet)
  p.box(right, floor + 6, front, right, floor + 8, front, B.IronFence)
  p.cell(right, floor + 9, front, B.SeaBeacon)
}

function stair(p: PrefabBuilder) {
  const z = FRONT + 1
  for (let step = 0; step < floor; step++) {
    const x = FOOT + step
    if (step) p.box(x, 1, z, x, step, z, B.GraphiteClinker)
    p.cell(x, step + 1, z, turned(p, B.GraphiteStairs, Side.right))
  }
  p.box(left, floor, z, left + 1, floor, z, B.PineDeck)
  p.box(left + 2, floor + 1, z, left + 2, floor + 1, z, B.IronFence)
  p.cell(left + 2, floor, z, B.PineDeck)
  p.box(left + 1, floor + 1, back, left + 1, floor + 3, back, B.Air)
}

/** Instruments below the window, a bunk for the night watch and Tamo's locker. */
function furnish(p: PrefabBuilder) {
  const y = floor + 1
  p.box(left + 3, y, front - 1, right - 1, y, front - 1, B.TinPlate)
  p.cell(left + 1, y, front - 1, B.EngineTelegraph + 2)
  p.cell(left + 3, y + 1, front - 1, B.MarconiSet + 1)
  p.cell(right - 1, y + 1, front - 1, B.WeatherGlass)
  p.cell(left + 4, y, front - 2, B.WoodenSeat)
  p.cell(left + 3, y + 2, back + 2, B.ElectricLamp)
  p.bed(right - 2, y, back + 1, 3)
  p.treasure(right - 1, y, back + 2, [{ id: Item.StormRivet, count: 3 }, { id: Item.CopperIngot, count: 5 },
    { id: Item.IronIngot, count: 4 }, { id: Item.OatCakes, count: 2 }])
}
