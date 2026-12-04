import { Block as B } from '../../../../block-ids'
import { AIR, type ShipCanvas } from './canvas'
import { Deck, HALF_BEAM, Station } from './frame'

/** Half breadth of the deckhouse on A deck; the promenade runs outboard of it. */
export const HOUSE = 10
/** Half breadth of the houses on the boat deck. */
export const BOAT_HOUSE = 7

const { boatDeckFront: FRONT, boatDeckEnd: END, promenadeFront, promenadeEnd } = Station
/** The forward part of the promenade that the builders glazed against spray. */
const SCREEN_END = 126

/** Boat-deck houses from forward to aft: officers and entrance, lounge roof, tank room, engine casing, second class. */
export const boatHouses: ReadonlyArray<readonly [from: number, to: number, roof: number]> = [
  [FRONT, 116, Deck.roof], [120, 134, Deck.roof - 1], [140, 160, Deck.roof], [166, 186, Deck.roof], [194, 203, Deck.roof],
]

/** A walled box with a floor left as it is: `wall` on the perimeter up to the roof, which gets `lid`. */
function house(c: ShipCanvas, half: number, floor: number, from: number, to: number, roof: number, lid: number) {
  c.fill(-half, floor + 1, from, half, roof - 1, to, AIR)
  for (const x of [-half, half]) c.fill(x, floor + 1, from, x, roof - 1, to, B.WhiteStrake)
  for (const s of [from, to]) c.fill(-half, floor + 1, s, half, roof - 1, s, B.WhiteStrake)
  c.fill(-half, roof, from, half, roof, to, lid)
}

/** Glaze every second panel of a fore-and-aft wall. */
function glaze(c: ShipCanvas, x: number, y0: number, y1: number, from: number, to: number) {
  const pane = c.across(B.PromenadeWindow, 1)
  for (let s = from; s <= to; s++) if (s % 3) for (const side of [-x, x]) c.swap(side, y0, s, side, y1, s, B.WhiteStrake, pane)
}

/** The promenade deck: a long house amidships, a bulwark outboard and the glazed screen forward. */
function promenadeDeck(c: ShipCanvas) {
  const planks = c.across(B.PineDeck, 1)
  c.fill(-HALF_BEAM, Deck.boat, FRONT, HALF_BEAM, Deck.boat, END, planks)
  house(c, HOUSE, Deck.A, FRONT, END, Deck.boat, planks)
  c.fill(-HOUSE + 1, Deck.A, FRONT + 1, HOUSE - 1, Deck.A, END - 1, B.Linoleum)
  glaze(c, HOUSE, Deck.A + 2, Deck.A + 3, FRONT + 2, END - 2)
  for (let s = promenadeFront; s <= promenadeEnd; s++) for (const x of [-HALF_BEAM, HALF_BEAM]) {
    c.set(x, Deck.A + 1, s, B.WhiteStrake)
    if (s < FRONT || s > END) continue
    const post = s % 4 === 0
    c.fill(x, Deck.A + 2, s, x, Deck.boat - 1, s, s <= SCREEN_END ? post ? B.WhiteStrake : c.across(B.PromenadeWindow, 1) : post ? B.IronFence : AIR)
  }
  for (const s of [promenadeFront, promenadeEnd]) c.fill(-HALF_BEAM, Deck.A + 1, s, HALF_BEAM, Deck.A + 1, s, B.WhiteStrake)
  for (const s of [Station.bridgeFront, Station.bridgeDeckEnd - 1]) c.fill(-HALF_BEAM, Deck.A + 1, s, HALF_BEAM, Deck.A + 1, s, B.IronFence)
}

/** Rails along the boat deck and the row of houses down its middle. */
function boatDeck(c: ShipCanvas) {
  for (let s = FRONT; s <= END; s++) for (const x of [-HALF_BEAM, HALF_BEAM]) c.set(x, Deck.boat + 1, s, B.IronFence)
  for (const s of [FRONT, END]) c.fill(-HALF_BEAM, Deck.boat + 1, s, HALF_BEAM, Deck.boat + 1, s, B.IronFence)
  for (const [from, to, roof] of boatHouses) {
    house(c, BOAT_HOUSE, Deck.boat, from, to, roof, B.WhiteStrake)
    c.fill(-BOAT_HOUSE + 1, Deck.boat, from + 1, BOAT_HOUSE - 1, Deck.boat, to - 1, B.Linoleum)
    if (roof === Deck.roof) glaze(c, BOAT_HOUSE, Deck.boat + 2, Deck.boat + 3, from + 2, to - 2)
  }
}

/** The navigating bridge: wing cabs, a glazed front and the wheelhouse behind the open bridge. */
function bridge(c: ShipCanvas) {
  const front = FRONT - 2
  c.fill(-HALF_BEAM - 1, Deck.boat, front, HALF_BEAM + 1, Deck.boat, FRONT, c.across(B.PineDeck, 1))
  c.fill(-HALF_BEAM - 1, Deck.boat + 1, front, HALF_BEAM + 1, Deck.boat + 1, front, B.WhiteStrake)
  c.fill(-BOAT_HOUSE, Deck.boat + 2, front, BOAT_HOUSE, Deck.roof - 1, front, c.across(B.PromenadeWindow))
  c.fill(-BOAT_HOUSE, Deck.roof, front, BOAT_HOUSE, Deck.roof, FRONT, B.WhiteStrake)
  for (const x of [-BOAT_HOUSE, BOAT_HOUSE]) c.fill(x, Deck.boat + 1, front, x, Deck.roof - 1, front, B.WhiteStrake)
  for (const side of [-1, 1]) {
    const x = side * (HALF_BEAM + 1)
    c.fill(x, Deck.boat + 1, front, x, Deck.boat + 1, FRONT, B.WhiteStrake)
    c.fill(x - side, Deck.roof, front, x, Deck.roof, FRONT, B.WhiteStrake)
    for (const s of [front, FRONT]) c.fill(x, Deck.boat + 2, s, x, Deck.roof - 1, s, B.WhiteStrake)
  }
  c.fill(-BOAT_HOUSE + 1, Deck.boat + 1, FRONT, BOAT_HOUSE - 1, Deck.boat + 2, FRONT, AIR)
  c.fill(-4, Deck.boat + 1, FRONT + 4, 4, Deck.roof - 1, FRONT + 4, B.WhiteStrake)
  c.fill(-4, Deck.boat + 1, FRONT + 4, -4, Deck.boat + 2, FRONT + 4, AIR)
}

/** Build everything above the bridge deck except funnels, masts and boats. */
export function raiseSuperstructure(c: ShipCanvas) {
  promenadeDeck(c)
  boatDeck(c)
  bridge(c)
}
