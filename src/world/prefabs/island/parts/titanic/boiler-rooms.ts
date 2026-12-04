import { Block as B } from '../../../../block-ids'
import { harbourBoilerPlaque, plaqueId } from '../../../../../blocks/families/brass-plaque'
import { stopValveId } from '../../../../../blocks/families/stop-valve'
import { Toward, type ShipCanvas } from './canvas'
import { Deck, bulkheads } from './frame'
import { ladder, lamps, watertightDoor } from './fittings'
import { boilerCentres, furnaceLevel, harbourFurnaceStation, harbourPlaqueAt, stopValveAt } from './machinery-plan'

const FLOOR = Deck.tankTop
const CATWALK = Deck.orlop + 1
const roomNames = ['Wegweiser · Kesselraum 6', 'Wegweiser · Kesselraum 5', 'Wegweiser · Kesselraum 4',
  'Wegweiser · Kesselraum 3', 'Wegweiser · Kesselraum 2', 'Wegweiser · Kesselraum 1'] as const

export interface BoilerRoomState {
  /** The boiler of room 1, counted from port, that the harbour watch keeps for the dynamos. */
  readonly harbourBoiler: number
  /** Chance from 0 to 1 that a furnace of the sea-going boilers already burns. */
  readonly steam: number
  /** How high the bunkers are trimmed, in blocks above the tank top. */
  readonly coal: number
  /** Seeded choice per cell and tag. */
  roll(tag: number, x: number, s: number): number
}

/** One Scotch boiler lying fore and aft: a drum five blocks across with three furnaces in each fired end. */
function boiler(c: ShipCanvas, centre: number, from: number, to: number, fronts: readonly number[], lit: (x: number, s: number) => boolean) {
  c.fill(centre - 1, FLOOR + 1, from, centre + 1, FLOOR + 5, to, B.BoilerShell)
  c.fill(centre - 2, FLOOR + 2, from, centre + 2, FLOOR + 4, to, B.BoilerShell)
  for (const s of fronts) for (let x = centre - 1; x <= centre + 1; x++) {
    c.set(x, furnaceLevel, s, lit(x, s) ? B.LitBoilerFurnace : B.BoilerFurnace)
  }
}

/** Coal trimmed against a bulkhead, with a tunnel on the centreline for the watertight door. */
function bunker(c: ShipCanvas, from: number, to: number, state: BoilerRoomState) {
  for (let s = from; s <= to; s++) for (let x = -12; x <= 12; x++) {
    if (Math.abs(x) <= 1) continue
    const top = FLOOR + Math.max(1, state.coal - Math.floor(state.roll(71, x, s) * 2))
    c.fill(x, FLOOR + 1, s, x, top, s, B.Coal)
  }
}

function room(c: ShipCanvas, index: number, state: BoilerRoomState) {
  const fore = bulkheads[3 + index], aft = bulkheads[4 + index]
  const harbour = index === 5
  const from = harbour ? harbourFurnaceStation : Math.floor((fore + aft) / 2) - 3
  const to = harbour ? from + 4 : from + 5
  bunker(c, fore + 1, fore + 2, state)
  bunker(c, aft - 2, aft - 1, state)
  const lit = (x: number, s: number) => !harbour && state.roll(72, x, s) < state.steam
  boilerCentres.forEach(centre => boiler(c, centre, from, to, harbour ? [from] : [from, to], lit))
  c.fill(-1, CATWALK, fore + 1, 1, CATWALK, aft - 1, B.SteelGrating)
  ladder(c, 2, fore + 3, FLOOR + 1, CATWALK + 1, Toward.forward)
  ladder(c, 2, aft - 3, FLOOR + 1, CATWALK + 1, Toward.aft)
  for (const x of [-10, -5, 5, 10]) c.fill(x, CATWALK, from + 2, x, Deck.F - 1, from + 2, B.BoilerShell)
  c.fill(-10, Deck.F - 1, from + 2, 10, Deck.F - 1, from + 2, B.BoilerShell)
  lamps(c, Deck.F - 1, [[-6, fore + 4], [6, fore + 4], [-6, aft - 4], [6, aft - 4]])
  lamps(c, FLOOR + 5, [[-6, from - 1], [6, from - 1], [-6, to + 1], [6, to + 1]])
  c.set(-1, CATWALK + 1, fore + 1, plaqueId(roomNames[index]))
  watertightDoor(c, 0, fore, index === 0 || state.roll(73, 0, fore) < .6)
}

/** The harbour watch: one boiler for light and winches, its engraved order and the main stop valve. */
function harbourWatch(c: ShipCanvas, state: BoilerRoomState) {
  const [vx, vy, vs] = stopValveAt, [px, py, ps] = harbourPlaqueAt
  c.set(vx, vy, vs, stopValveId(state.harbourBoiler, c.bearing))
  c.set(px, py, ps, harbourBoilerPlaque(state.harbourBoiler))
  c.fill(vx, vy + 1, vs, vx, CATWALK - 1, vs, B.BoilerShell)
  c.set(vx, CATWALK, vs, B.BoilerShell)
}

/** Fit out the six boiler rooms between bulkheads D and K. */
export function fitBoilerRooms(c: ShipCanvas, state: BoilerRoomState) {
  for (let index = 0; index < 6; index++) room(c, index, state)
  harbourWatch(c, state)
}
