import { Block as B, Item } from '../../../../block-ids'
import { pane, Side, turned } from '../../drawing/bearings'
import { sculpt } from '../../drawing/sculpt'
import { treads } from './hull'
import { BOW, BULKHEADS, UPPER, type Paint } from './plan'
import type { TiltedBuilder } from './tilted-builder'

const REAR = BULKHEADS[1]
const FRONT = BOW + 2
const CEILING = UPPER + 5
const HALF = 5

/** The raised cab leans its glass front out over the bow. */
export function cab(p: TiltedBuilder, { plate, stripe }: Paint) {
  sculpt(p, [-HALF, UPPER, REAR], [HALF, CEILING, FRONT], (x, y, z) => {
    const side = Math.abs(x) === HALF, front = z === FRONT, rear = z === REAR
    if (y === CEILING || y === UPPER) return side && front ? undefined : y === UPPER ? B.PineDeckAthwart : stripe
    if (!side && !front && !rear) return B.Air
    if (side && front) return B.EngineCasting
    const glazed = !rear && y > UPPER + 1 && (front || z > REAR + 2) && (front ? x : z) % 3 !== 0
    return glazed ? pane(p, B.PromenadeWindow, side) : y === UPPER + 1 ? stripe : plate
  })
  p.box(-1, UPPER + 1, REAR, 1, UPPER + 3, REAR, B.Air)
  treads(p, [1 - HALF, HALF - 1], UPPER, [REAR + 1, FRONT - 1])
  for (const x of [-4, 4]) p.cell(x, CEILING + 1, FRONT, B.Sunlens)
  for (const x of [-3, 0, 3]) p.cell(x, UPPER - 1, FRONT, B.Glow)
}

/** Wheel, telegraph and seat look out over the fall; the log chest stands by the door. */
export function controls(p: TiltedBuilder) {
  p.cell(0, UPPER + 1, FRONT - 1, turned(p, B.ShipWheel, Side.back))
  p.cell(0, UPPER + 1, FRONT - 3, turned(p, B.WickerChair, Side.back))
  p.cell(2, UPPER + 1, FRONT - 1, B.EngineTelegraph)
  p.cell(-2, UPPER + 1, FRONT - 1, B.Binnacle)
  p.cell(0, CEILING - 1, FRONT - 4, B.ElectricLamp)
  p.treasure(4, UPPER + 1, FRONT - 3, [{ id: Item.TitaniumIngot, count: 3 }, { id: Item.Glass, count: 8 }, { id: Item.CopperIngot, count: 4 }])
}
