import { Block as B, Item } from '../../../../block-ids'
import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'
import { Side, turned } from '../../drawing/bearings'
import { sculpt } from '../../drawing/sculpt'
import { BULKHEADS, LOWER, STERN, UPPER } from './plan'
import type { TiltedBuilder } from './tilted-builder'

/** A lying boiler with two fires on one side and the stairs to the quarters on the other. */
export function engineRoom(p: TiltedBuilder) {
  sculpt(p, [-4, LOWER + 1, STERN + 2], [-2, LOWER + 4, 1], (x, y) =>
    Math.hypot(x + 3.3, y - LOWER - 2.5) < 2 ? B.BoilerShell : undefined)
  for (const z of [-5, -2]) p.cell(-2, LOWER + 2, z, B.LitBoilerFurnace)
  p.box(-3, LOWER + 4, 0, -3, UPPER, 0, B.FunnelPlate)
  p.cell(-4, LOWER + 1, 2, B.Coal)
  p.cell(-3, LOWER + 1, 2, B.Coal)
  for (let step = 0; step < UPPER - LOWER; step++) {
    const z = step - 5, y = LOWER + 1 + step
    p.box(3, y + 1, z, 4, UPPER + 2, z, B.Air)
    p.box(3, y, z, 4, y, z, turned(p, B.GraphiteStairs, Side.front))
  }
  p.box(4, LOWER + 1, -1, 4, LOWER + 2, 0, B.EngineCasting)
  p.cell(0, UPPER - 1, -3, B.ElectricLamp)
}

/** The last load reaches through the hatch in the deck; a lane stays free beside it. */
export function oreHold(p: TiltedBuilder, site: IslandPrefab, ore: number) {
  const [from, to] = [BULKHEADS[0] + 1, BULKHEADS[1] - 1]
  p.box(-3, UPPER, from + 1, 2, UPPER, to - 1, B.Air)
  sculpt(p, [-4, LOWER + 1, from], [-2, UPPER + 1, to], (x, y, z) => {
    const heap = LOWER + 6 - Math.abs(z - 6.5) * 1.3 - Math.abs(x + 3.5) * .8
    return y > heap ? undefined : site.roll(90 + y, x, z) < .45 ? ore : B.RedClay
  })
  p.treasure(3, LOWER + 1, to, [{ id: ore, count: 12 }, { id: Item.IronIngot, count: 6 }])
  p.cell(4, LOWER + 1, to, B.FreightCrate)
  p.cell(4, UPPER - 1, 6, B.ElectricLamp)
}

/** Three bunks on one side, a table, books and the weather glass on the other. */
export function quarters(p: TiltedBuilder) {
  for (const z of [-6, -3, 0]) {
    p.bed(-5, UPPER + 1, z, 1)
    p.cell(-6, UPPER + 1, z + 1, B.SteamerTrunk)
  }
  p.box(2, UPPER + 1, -5, 2, UPPER + 1, -2, B.IronBridgeGuard)
  p.cell(0, UPPER + 1, -7, B.DiningTable)
  p.cell(0, UPPER + 2, -7, B.PlaceSetting)
  p.cell(1, UPPER + 1, -7, B.WoodenSeat)
  p.cell(-1, UPPER + 1, -7, B.WoodenSeat)
  p.cell(6, UPPER + 1, -3, B.Bookcase)
  p.cell(6, UPPER + 1, -6, B.WeatherGlass)
  for (const x of [-3, 4]) p.cell(x, UPPER + 4, 1, B.ElectricLamp)
}
