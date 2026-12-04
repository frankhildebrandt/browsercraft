import { Block as B } from '../../../../block-ids'
import { AIR, type ShipCanvas } from './canvas'
import { Deck, Station, bulkheads } from './frame'
import { plated, weatherDeck } from './hull'

type Span = readonly [from: number, to: number]

/** Stations each deck runs through. Machinery spaces stay open from the tank top to their casings. */
const deckSpans: ReadonlyArray<readonly [level: number, spans: readonly Span[]]> = [
  [Deck.tankTop, [[3, 258]]],
  [Deck.orlop, [[12, 58], [198, 246]]],
  [Deck.G, [[12, 58], [198, 250]]],
  [Deck.F, [[8, 160], [181, 255]]],
  [Deck.E, [[4, 262]]],
  [Deck.D, [[2, 265]]],
  [Deck.C, [[0, 268]]],
  [Deck.B, [[0, 268]]],
  [Deck.A, [[Station.bridgeFront, Station.bridgeDeckEnd - 1]]],
]

/** Whether the sky is open above a deck cell of the hull. */
const open = (level: number, s: number) => weatherDeck(s) === level

/** Lay planked weather decks and linoleum tween decks inside the plating. */
export function layDecks(c: ShipCanvas) {
  const planks = c.across(B.PineDeck, 1)
  for (const [level, spans] of deckSpans) for (const [from, to] of spans) for (let s = from; s <= to; s++) {
    if (level > weatherDeck(s)) continue
    const half = plated(s, level) - Number(!open(level, s))
    if (half < 0) continue
    const cover = level === Deck.tankTop ? B.BoilerShell : open(level, s) ? planks : B.Linoleum
    c.fill(-half, level, s, half, level, s, cover)
  }
}

/** Raise the fifteen watertight bulkheads from the tank top to the underside of E deck. */
export function raiseBulkheads(c: ShipCanvas) {
  for (const s of bulkheads) for (let y = Deck.tankTop + 1; y < Deck.E; y++) {
    const half = plated(s, y) - 1
    if (half >= 0) c.fill(-half, y, s, half, y, s, y < Deck.G ? B.BoilerShell : B.WhiteStrake)
  }
}

/** Solid bulwarks along the well decks and open rails round the forecastle and poop. */
export function fenceWeatherDecks(c: ShipCanvas) {
  for (let s = 0; s < 269; s++) {
    const level = weatherDeck(s)
    if (level === Deck.A) continue
    const half = plated(s, level)
    const guard = level === Deck.C ? B.WhiteStrake : B.IronFence
    for (let x = -half; x <= half; x++) {
      const edge = Math.abs(x) === half || Math.abs(x) > plated(s - 1, level) || Math.abs(x) > plated(s + 1, level)
      if (edge) c.set(x, level + 1, s, guard)
    }
  }
}

/** Cut a doorway two blocks high through whatever wall stands in the given cells. */
export function doorway(c: ShipCanvas, x0: number, level: number, s0: number, x1 = x0, s1 = s0) {
  c.fill(x0, level + 1, s0, x1, level + 2, s1, AIR)
}
