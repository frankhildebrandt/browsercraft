import { Block as B } from '../../../../block-ids'
import { plaqueId } from '../../../../../blocks/families/brass-plaque'
import { engineCrankId } from '../../../../../blocks/families/engine-crank'
import { engineTelegraphId } from '../../../../../blocks/families/engine-telegraph'
import { throttleId } from '../../../../../blocks/families/engine-throttle'
import { AIR, Toward, type ShipCanvas } from './canvas'
import { Deck } from './frame'
import { ladder, lamps, watertightDoor } from './fittings'
import { crankLevel, crankStations, engineCentres, engineTelegraphAt, throttleAt } from './machinery-plan'

const FLOOR = Deck.tankTop
const GALLERY = Deck.orlop + 1
const TOPS = Deck.G + 1

export interface EngineRoomState {
  /** The order shown on the bridge telegraph, counted from zero. */
  readonly order: number
  roll(tag: number, x: number, s: number): number
}

/** One four-cylinder triple-expansion engine: bedplate, cranks, columns and the cylinders above them. */
function reciprocatingEngine(c: ShipCanvas, x: number) {
  const first = crankStations[0], last = crankStations[crankStations.length - 1]
  c.fill(x - 1, FLOOR + 1, first - 1, x + 1, FLOOR + 1, last + 1, B.EngineCasting)
  c.fill(x, crankLevel, first - 1, x, crankLevel, last + 1, B.EngineCasting)
  for (const s of crankStations) c.set(x, crankLevel, s, engineCrankId(c.bearing, false))
  for (const side of [-1, 1]) {
    for (let s = first - 2; s <= last + 2; s += 4) c.fill(x + side, crankLevel, s, x + side, GALLERY, s, B.EngineCasting)
    c.fill(x + side, GALLERY, first - 2, x + side, GALLERY, last + 2, B.EngineCasting)
  }
  const bores = [2, 1, 1, 2]
  crankStations.forEach((s, cylinder) => {
    const bore = bores[cylinder]
    c.fill(x - bore, GALLERY + 1, s - 1, x + bore, TOPS + 1, s + 1, B.EngineCasting)
    c.fill(x - 1, TOPS + 2, s - 1, x + 1, TOPS + 2, s + 1, B.BrassPanel)
    c.fill(x, crankLevel + 1, s, x, GALLERY, s, AIR)
  })
}

/** Gratings between and outboard of the engines, reached by one ladder from E deck to the tank top. */
function galleries(c: ShipCanvas) {
  for (const level of [GALLERY, TOPS + 2]) {
    c.fill(-2, level, 162, 2, level, 179, B.SteelGrating)
    for (const side of [-1, 1]) c.fill(side * 10, level, 162, side * 12, level, 179, B.SteelGrating)
    c.fill(-12, level, 179, 12, level, 180, B.SteelGrating)
  }
  ladder(c, 5, 180, FLOOR + 1, Deck.E + 1, Toward.aft)
  c.set(5, Deck.E + 2, 180, AIR)
}

function reciprocatingRoom(c: ShipCanvas, state: EngineRoomState) {
  for (const x of engineCentres) reciprocatingEngine(c, x)
  galleries(c)
  const [tx, ty, ts] = throttleAt, [ex, ey, es] = engineTelegraphAt
  c.set(tx, ty, ts, throttleId(state.order, c.bearing))
  c.set(ex, ey, es, engineTelegraphId(0))
  c.set(-1, ty, ts, plaqueId('Wegweiser · Kolbenmaschinenraum'))
  lamps(c, Deck.E - 1, [[0, 164], [0, 172], [-11, 168], [11, 168], [-11, 176], [11, 176]])
  lamps(c, GALLERY - 1, [[-10, 163], [10, 163], [0, 170], [-10, 178], [10, 178]])
  watertightDoor(c, -3, 160, true)
}

/** The low-pressure Parsons turbine on the centreline with a condenser on either side. */
function turbineRoom(c: ShipCanvas) {
  c.fill(-2, FLOOR + 1, 185, 2, FLOOR + 5, 194, B.EngineCasting)
  c.fill(-3, FLOOR + 2, 186, 3, FLOOR + 4, 193, B.EngineCasting)
  c.fill(-1, FLOOR + 6, 187, 1, Deck.F - 1, 189, B.BoilerShell)
  for (const side of [-1, 1]) {
    c.fill(side * 8, FLOOR + 1, 185, side * 11, FLOOR + 3, 194, B.BoilerShell)
    c.fill(side * 4, FLOOR + 3, 189, side * 7, FLOOR + 3, 190, B.BoilerShell)
    c.fill(side * 6, crankLevel, 182, side * 6, crankLevel, 197, B.EngineCasting)
  }
  c.set(-5, FLOOR + 1, 183, plaqueId('Wegweiser · Turbinenraum'))
  lamps(c, Deck.F - 1, [[-6, 184], [6, 184], [-6, 195], [6, 195]])
  watertightDoor(c, -4, 181, true)
}

/** Four 400-kilowatt dynamos and the main switchboard on the after bulkhead. */
function dynamoRoom(c: ShipCanvas) {
  for (const x of [-9, 9]) for (const s of [201, 207]) {
    c.fill(x - 1, FLOOR + 1, s, x + 1, FLOOR + 2, s + 3, B.EngineCasting)
    c.fill(x - 1, FLOOR + 2, s + 1, x + 1, FLOOR + 3, s + 2, B.BeatenCopper)
  }
  c.fill(-3, FLOOR + 1, 213, 3, FLOOR + 3, 213, B.BrassPanel)
  for (const side of [-1, 1]) c.fill(side * 6, crankLevel, 199, side * 6, crankLevel, 213, B.EngineCasting)
  c.fill(0, crankLevel, 196, 0, crankLevel, 212, B.EngineCasting)
  c.set(-2, FLOOR + 1, 200, plaqueId('Wegweiser · Dynamoraum'))
  lamps(c, Deck.orlop - 1, [[-4, 203], [4, 203], [-4, 210], [4, 210]])
  watertightDoor(c, -4, 198, true)
}

/** Three propeller shafts run aft through the tunnel; the wing shafts leave the hull in their bossings. */
function shaftTunnel(c: ShipCanvas, state: EngineRoomState) {
  for (let s = 214; s <= 259; s++) {
    for (const x of [-6, 0, 6]) if (x || s < 259) c.plate(x, crankLevel, s > 243 && x ? 243 : s, B.EngineCasting)
  }
  c.set(-2, FLOOR + 1, 216, plaqueId('Wegweiser · Wellentunnel'))
  lamps(c, Deck.orlop - 1, [[-3, 218], [3, 226], [-2, 236]])
  watertightDoor(c, -3, 214, state.roll(74, 0, 214) < .7)
  watertightDoor(c, -2, 230, state.roll(74, 0, 230) < .7)
}

/** Fit out the machinery spaces abaft the boiler rooms. */
export function fitEngineRooms(c: ShipCanvas, state: EngineRoomState) {
  reciprocatingRoom(c, state)
  turbineRoom(c)
  dynamoRoom(c)
  shaftTunnel(c, state)
}
