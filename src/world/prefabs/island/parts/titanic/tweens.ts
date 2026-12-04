import { Deck } from './frame'
import type { Tween } from './joinery'

const tween = (level: number, next: number): Tween => ({ level, top: next - 1 })

/** The walkable spaces between two decks, named after the deck that forms their floor. */
export const Tweens = {
  tankTop: tween(Deck.tankTop, Deck.orlop), orlop: tween(Deck.orlop, Deck.G), G: tween(Deck.G, Deck.F),
  F: tween(Deck.F, Deck.E), E: tween(Deck.E, Deck.D), D: tween(Deck.D, Deck.C), C: tween(Deck.C, Deck.B),
  B: tween(Deck.B, Deck.A), A: tween(Deck.A, Deck.boat), boat: tween(Deck.boat, Deck.roof),
} as const
