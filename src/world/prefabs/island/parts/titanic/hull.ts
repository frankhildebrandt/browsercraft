import { Block as B } from '../../../../block-ids'
import { AIR, type ShipCanvas } from './canvas'
import { Deck, KEEL, LENGTH, Station } from './frame'
import { halfBreadth } from './hull-form'

/** Floor level of the weather deck that closes the hull at a station. */
export function weatherDeck(s: number) {
  if (s < Station.forecastleEnd || s >= Station.poopStart) return Deck.B
  return s < Station.bridgeFront || s >= Station.bridgeDeckEnd ? Deck.C : Deck.A
}

/** Half breadth of the plated hull, or -1 above the weather deck and outside the moulded form. */
export function plated(s: number, y: number) {
  return s < 0 || s >= LENGTH || y > weatherDeck(s) ? -1 : halfBreadth(s, y)
}

/** Black topsides over red antifouling, a gold sheer line and white upper works. */
function strake(y: number) {
  if (y <= 0) return B.AntifoulingPlate
  if (y < Deck.C - 1) return B.HullPlate
  return y === Deck.C - 1 ? B.SheerStrake : B.WhiteStrake
}

/** A cell faces the sea beside, below or across a corner of the waterline it lies on. */
const exposed = (x: number, y: number, s: number, half: number) =>
  Math.abs(x) === half || Math.abs(x) >= plated(s - 1, y) || Math.abs(x) >= plated(s + 1, y) || Math.abs(x) > plated(s, y - 1)

/**
 * Plate the hull wherever a cell faces the sea, so the dry interior has no diagonal leaks. Plating the corners
 * too joins every waterline face to face, and the overhanging bow and counter hang on the strakes amidships.
 */
export function plateHull(c: ShipCanvas) {
  for (let s = 0; s < LENGTH; s++) for (let y = KEEL; y <= weatherDeck(s); y++) {
    const half = plated(s, y)
    c.seal(y, s, half)
    for (let x = -half; x <= half; x++) {
      if (exposed(x, y, s, half)) c.plate(x, y, s, strake(y))
      else c.set(x, y, s, AIR)
    }
  }
}

interface SidelightRow { y: number; from: number; to: number; every: number; tall?: true }

const sidelightRows: readonly SidelightRow[] = [
  { y: Deck.G + 2, from: 16, to: 54, every: 3 }, { y: Deck.G + 2, from: 202, to: 242, every: 3 },
  { y: Deck.F + 2, from: 14, to: 250, every: 3 }, { y: Deck.E + 1, from: 10, to: 256, every: 3 },
  { y: Deck.D + 2, from: 8, to: 260, every: 2 }, { y: Deck.C + 2, from: 6, to: 36, every: 3 },
  { y: Deck.C + 2, from: 56, to: 218, every: 2 }, { y: Deck.C + 2, from: 238, to: 264, every: 3 },
  { y: Deck.B + 1, from: 58, to: 216, every: 3, tall: true },
]

/** Cut the rows of sidelights into plating that runs fore and aft, and the tall windows of the bridge deck. */
export function cutSidelights(c: ShipCanvas) {
  for (const { y, from, to, every, tall } of sidelightRows) {
    for (let s = from; s <= to; s++) {
      const half = plated(s, y)
      if (s % every || half < 4 || plated(s - 1, y) !== half || plated(s + 1, y) !== half) continue
      const glass = c.across(tall ? B.PromenadeWindow : y < Deck.C ? B.Porthole : B.WhitePorthole, 1)
      for (const x of [-half, half]) for (let h = y; h <= y + Number(tall ?? 0); h++) c.plate(x, h, s, glass)
    }
  }
}

/** Three bronze propellers on their shafts and the rudder under the counter. */
export function hangSternGear(c: ShipCanvas) {
  const shaft = Deck.tankTop + 2
  for (const [x, s] of [[-6, 244], [6, 244], [0, 260]] as const) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 1], [-2, -1], [1, -2], [-1, 2]]) c.plate(x + dx, shaft + dy, s, B.BrassPanel)
    for (let ds = -1; ds <= 1; ds++) c.plate(x, shaft, s + ds, B.EngineCasting)
  }
  for (let y = KEEL + 1; y <= 2; y++) c.plate(0, y, 262, B.AntifoulingPlate)
  for (let y = KEEL + 1; y <= 0; y++) for (let s = 263; s <= 266; s++) c.plate(0, y, s, B.AntifoulingPlate)
}
