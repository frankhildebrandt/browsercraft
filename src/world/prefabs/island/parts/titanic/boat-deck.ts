import { Block as B } from '../../../../block-ids'
import { plaqueId } from '../../../../../blocks/families/brass-plaque'
import { bridgeTelegraphId } from '../../../../../blocks/families/engine-telegraph'
import { whistlePullId } from '../../../../../blocks/families/ship-whistle'
import { AIR, Toward, type ShipCanvas } from './canvas'
import { Deck, HALF_BEAM, Station } from './frame'
import { door, partition, type Roll } from './joinery'
import { wheelAt, whistleAt, whistlePullAt } from './machinery-plan'
import { BOAT_HOUSE } from './superstructure'
import { Tweens } from './tweens'

const { boat } = Tweens
const FLOOR = Deck.boat
const BOAT_LENGTH = 9
/** First stations of the eight boats on either side, in the forward and the after group. */
const boatStations = [64, 74, 84, 94, 162, 172, 182, 192] as const

/** A clinker-built boat of 9 by 3 blocks under its canvas cover, or stripped and swung out for the drill. */
function lifeboat(c: ShipCanvas, side: number, s: number, swungOut: boolean) {
  const x = side * (swungOut ? HALF_BEAM + 2 : HALF_BEAM - 2)
  const y = FLOOR + (swungOut ? 0 : 1)
  for (let i = 0; i < BOAT_LENGTH; i++) {
    const end = i === 0 || i === BOAT_LENGTH - 1
    for (let dx = end ? 0 : -1; dx <= (end ? 0 : 1); dx++) {
      c.set(x + dx, y, s + i, B.LifeboatPlanking)
      const gunwale = end || dx !== 0
      c.set(x + dx, y + 1, s + i, swungOut ? gunwale ? B.LifeboatPlanking : AIR : B.CanvasLinen)
    }
  }
  if (swungOut) for (const i of [2, 4, 6]) c.set(x, y + 1, s + i, B.WoodenSeat)
  for (const at of [s - 1, s + BOAT_LENGTH]) {
    const post = side * HALF_BEAM
    c.set(post, FLOOR + 1, at, c.facing(B.Davit, side > 0 ? Toward.starboard : Toward.port))
    c.set(post, FLOOR + 2, at, c.facing(B.Davit, side > 0 ? Toward.starboard : Toward.port))
  }
}

/** Sixteen boats under Welin davits. `drill` picks the one that hangs outboard for the Board of Trade inspection. */
function lifeboats(c: ShipCanvas, drill: number) {
  boatStations.forEach((s, index) => {
    for (const side of [-1, 1]) lifeboat(c, side, s, drill === index * 2 + Number(side > 0))
  })
}

/** Wheel, compass and telegraphs on the navigating bridge, and the whistle cord in the wheelhouse. */
function navigatingBridge(c: ShipCanvas, order: number) {
  const front = Station.boatDeckFront
  c.set(wheelAt[0], wheelAt[1], wheelAt[2], c.facing(B.ShipWheel, Toward.forward))
  c.set(0, FLOOR + 1, front - 1, B.Binnacle)
  for (const x of [-3, 3]) c.set(x, FLOOR + 1, front - 1, bridgeTelegraphId(order))
  const [px, py, ps] = whistlePullAt, [wx, wy, ws] = whistleAt
  c.set(px, py, ps, whistlePullId(c.bearing))
  c.set(wx, wy, ws, B.SteamWhistle)
  c.set(5, FLOOR + 1, front + 1, plaqueId('Wegweiser · Kommandobrücke und Ruderhaus'))
  c.set(-HALF_BEAM, FLOOR + 2, front - 1, B.ShipBell)
  for (const x of [-5, 5]) c.set(x, boat.top, front - 1, B.ElectricLamp)
  c.set(-2, boat.top, front + 2, B.ElectricLamp)
}

/** Captain, wireless and gymnasium to starboard of a passage along the port side of the officers' house. */
function officersHouse(c: ShipCanvas, marconiClue: number, roll: Roll) {
  partition(c, boat, -3, 65, -3, 92, B.WoodPaneling)
  for (const s of [64, 71, 79, 85, 92]) partition(c, boat, -2, s, BOAT_HOUSE - 1, s, B.WoodPaneling)
  for (const s of [68, 82, 89]) door(c, boat, -3, s)
  c.bed(5, FLOOR + 1, 66, Toward.aft)
  c.set(1, FLOOR + 1, 65, B.DiningTable)
  c.set(1, FLOOR + 1, 70, B.Bookcase)
  c.set(-2, FLOOR + 1, 69, plaqueId('Wegweiser · Kapitänskajüte'))
  c.set(4, FLOOR + 1, 84, B.MarconiSet)
  c.set(5, FLOOR + 1, 84, marconiClue)
  c.set(2, FLOOR + 1, 80, c.facing(B.WickerChair, Toward.aft))
  c.set(-2, FLOOR + 1, 80, plaqueId('Wegweiser · Marconi-Funkraum'))
  for (const [x, s] of [[1, 87], [4, 88], [2, 90]] as const) c.set(x, FLOOR + 1, s, B.GymApparatus)
  if (roll(96, 0, 88) < .5) c.set(5, FLOOR + 1, 91, B.UpholsteredBench)
  c.set(-2, FLOOR + 1, 86, plaqueId('Wegweiser · Turnsaal'))
  for (const s of [67, 82, 89]) c.set(3, boat.top, s, B.ElectricLamp)
  for (const s of [66, 78, 90]) c.set(-5, boat.top, s, B.ElectricLamp)
  for (const s of [66, 90, 99]) door(c, boat, -BOAT_HOUSE, s)
  door(c, boat, BOAT_HOUSE, 99)
  door(c, boat, BOAT_HOUSE, 89)
  for (const x of [-BOAT_HOUSE, BOAT_HOUSE]) door(c, boat, x, 199)
}

/** Deck chairs along the promenade and benches between the boats. */
function deckFurniture(c: ShipCanvas, roll: Roll) {
  for (let s = 130; s <= 158; s += 2) for (const side of [-1, 1]) {
    if (roll(97, side, s) < .6) c.set(side * (HALF_BEAM - 2), FLOOR + 1, s, c.facing(B.DeckChair, side > 0 ? Toward.port : Toward.starboard))
  }
  for (let s = 66; s <= 200; s += 3) for (const side of [-1, 1]) {
    if (roll(98, side, s) < .5) c.set(side * (HALF_BEAM - 2), Deck.A + 1, s, c.facing(B.DeckChair, side > 0 ? Toward.port : Toward.starboard))
  }
}

export interface BoatDeckState { readonly order: number; readonly drill: number; readonly marconiClue: number }

/** Fit the boat deck: bridge, officers' house, boats and deck chairs. */
export function fitBoatDeck(c: ShipCanvas, state: BoatDeckState, roll: Roll) {
  navigatingBridge(c, state.order)
  officersHouse(c, state.marconiClue, roll)
  lifeboats(c, state.drill)
  deckFurniture(c, roll)
}
