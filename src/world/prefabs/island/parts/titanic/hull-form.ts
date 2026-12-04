import { Deck, HALF_BEAM, KEEL, LENGTH, Station } from './frame'

const clamp = (t: number) => Math.max(0, Math.min(1, t))
const ease = (t: number, power: number) => 1 - (1 - clamp(t)) ** power
const lerp = (a: number, b: number, t: number) => a + (b - a) * clamp(t)

const ENTRANCE = 72
const RUN_START = 180
const DECK_ENTRANCE = 46
const COUNTER_START = 226

/** Half breadth of the load waterline: a fine entrance, a long parallel body and a run to the stern post. */
function waterPlan(s: number) {
  if (s < ENTRANCE) return HALF_BEAM * ease(s / ENTRANCE, 1.75)
  if (s <= RUN_START) return HALF_BEAM
  const t = (s - RUN_START) / (Station.sternPost + 1 - RUN_START)
  return t >= 1 ? -1 : HALF_BEAM * (1 - t ** 1.9)
}

/** Half breadth at shelter-deck height: fuller shoulders forward and the elliptical counter aft. */
export function deckPlan(s: number) {
  if (s < DECK_ENTRANCE) return HALF_BEAM * ease(s / DECK_ENTRANCE, 2.3)
  if (s <= COUNTER_START) return HALF_BEAM
  const t = (s - COUNTER_START) / (LENGTH - .5 - COUNTER_START)
  return HALF_BEAM * Math.sqrt(Math.max(0, 1 - t ** 2.2))
}

/** How strongly the underwater section narrows to a V, from the box-shaped midbody to both ends. */
function deadrise(s: number) {
  if (s < ENTRANCE) return 1 - s / ENTRANCE
  if (s > RUN_START) return clamp((s - RUN_START) / 70)
  return 0
}

/** Lowest hull level at a station: the cut-away forefoot forward and the rising counter abaft the stern post. */
export function hullBottom(s: number) {
  if (s < 3) return KEEL + 3 - s
  if (s > Station.sternPost) return 2 + Math.floor((s - Station.sternPost) * .55)
  if (s > 246) return KEEL + Math.floor((s - 246) * .3)
  return KEEL
}

/**
 * Half breadth in whole blocks of the moulded hull at a station and level, or -1 outside it.
 * A value of 0 is the single centreline column of the stem and stern post.
 */
export function halfBreadth(s: number, y: number) {
  if (s < 0 || s >= LENGTH || y < hullBottom(s)) return -1
  const top = deckPlan(s)
  if (y >= Deck.D) return Math.round(top)
  const water = waterPlan(s)
  if (y >= 0) return water < 0 ? Math.round(top * (y / Deck.D) ** .8) : Math.round(lerp(water, top, y / Deck.D))
  if (water < 0) return -1
  const depth = y / KEEL
  const bilge = y === KEEL ? 2 : y === KEEL + 1 ? 1 : 0
  return Math.max(0, Math.round(water * (1 - .88 * deadrise(s) * depth ** 1.25)) - bilge)
}

/** Whether a cell lies within the moulded hull volume. */
export const insideHull = (x: number, y: number, s: number) => Math.abs(x) <= halfBreadth(s, y)
