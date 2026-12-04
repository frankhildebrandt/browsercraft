import { Block as B } from '../../../../block-ids'
import type { ShipCanvas } from './canvas'
import { bulkheads } from './frame'
import { cabinRow, corridorLamps, door, inboardRooms, type Klass, type Roll, type Tween } from './joinery'
import { Tweens } from './tweens'

const CORRIDOR_WALL = 7

interface Block { readonly tween: Tween; readonly from: number; readonly to: number; readonly port: Klass; readonly starboard: Klass }

/** Cabin rows on both sides, two corridors and the service rooms between them. */
function cabinBlock(c: ShipCanvas, { tween, from, to, port, starboard }: Block, roll: Roll) {
  cabinRow(c, { tween, side: -1, wall: CORRIDOR_WALL, from, to, klass: port, roll })
  cabinRow(c, { tween, side: 1, wall: CORRIDOR_WALL, from, to, klass: starboard, roll })
  inboardRooms(c, tween, from, to, roll)
  corridorLamps(c, tween, 5, from, to)
}

const { E, D, C, B: bridgeDeck, F, G } = Tweens

/** Passenger and crew cabins deck by deck. Public rooms and stair halls are cut into them afterwards. */
const blocks: readonly Block[] = [
  { tween: bridgeDeck, from: 58, to: 150, port: 1, starboard: 1 },
  { tween: C, from: 58, to: 150, port: 1, starboard: 1 }, { tween: C, from: 162, to: 216, port: 2, starboard: 2 },
  { tween: D, from: 58, to: 86, port: 1, starboard: 1 }, { tween: D, from: 208, to: 244, port: 3, starboard: 2 },
  { tween: E, from: 20, to: 40, port: 3, starboard: 3 }, { tween: E, from: 44, to: 148, port: 3, starboard: 1 },
  { tween: E, from: 150, to: 240, port: 3, starboard: 2 },
  { tween: F, from: 14, to: 25, port: 3, starboard: 3 }, { tween: F, from: 27, to: 40, port: 3, starboard: 3 },
  { tween: F, from: 42, to: 57, port: 3, starboard: 3 }, { tween: F, from: 59, to: 73, port: 3, starboard: 3 },
  { tween: F, from: 127, to: 143, port: 2, starboard: 2 }, { tween: F, from: 182, to: 197, port: 2, starboard: 2 },
  { tween: F, from: 199, to: 213, port: 3, starboard: 3 }, { tween: F, from: 215, to: 229, port: 3, starboard: 3 },
  { tween: F, from: 231, to: 245, port: 3, starboard: 3 },
  { tween: G, from: 14, to: 25, port: 3, starboard: 3 }, { tween: G, from: 27, to: 40, port: 3, starboard: 3 },
  { tween: G, from: 215, to: 229, port: 3, starboard: 3 }, { tween: G, from: 231, to: 245, port: 3, starboard: 3 },
]

/** Open both corridors through the watertight bulkheads of the cabin decks below E deck. */
function bulkheadPassages(c: ShipCanvas) {
  const pierced: ReadonlyArray<readonly [Tween, number, number]> = [[F, 12, 158], [F, 182, 250], [G, 12, 56], [G, 200, 248]]
  for (const [tween, from, to] of pierced) for (const s of bulkheads) {
    if (s < from || s > to) continue
    for (const x of [-6, -5, 5, 6]) door(c, tween, x, s)
  }
}

/** Fit every cabin deck with its staterooms, berths and corridors. */
export function fitAccommodation(c: ShipCanvas, roll: Roll) {
  for (const block of blocks) cabinBlock(c, block, roll)
  bulkheadPassages(c)
  for (const x of [-6, -5, 5, 6]) c.fill(x, E.level, 20, x, E.level, 240, B.Linoleum)
}
