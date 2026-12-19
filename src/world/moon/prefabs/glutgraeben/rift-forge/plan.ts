import { cleft, type Siting } from '../../siting'

/** Radius of the hanging platform; its deck is local height 0. */
export const DECK = 10
/** First and last row of a wrist, counted from the middle of the cleft. */
export const WRIST = { front: 14, back: 20 } as const
/** Outer half width of the square stair shaft and radius of the gallery at its foot. */
export const SHAFT = 4
export const GALLERY = 8

/** Highest and lowest place for the gallery below the deck. */
const DESCENT = { shortest: 9, longest: 20 } as const
/** Blocks of air between the gallery and the embers. */
const CLEARANCE = 4

/** Rise in front of a gate that still leaves it in plain view. */
const GATE_STEP = 2

const spans = cleft(WRIST.front + 2, 13)

/** A cleft with even banks for both wrists and enough width for a round stair between its walls. */
export const forgeCleft: Siting = relief => {
  const seat = spans(relief)
  if (!seat) return
  const alongX = seat.facing === 0
  const at = (x: number, z: number) => (alongX ? relief(x, z) : relief(z, x)) - seat.y
  const banks = [-9, 0, 9].flatMap(x => [at(x, WRIST.back), at(x, -WRIST.back)])
  const walls = [-GALLERY, GALLERY].map(z => Math.max(0, at(0, z) + 12))
  const uneven = banks.reduce((sum, height) => sum + Math.abs(height), 0)
  const buried = [-4, 0, 4].flatMap(x => [1, 3, 6].flatMap(step => [at(x, WRIST.back + step), at(x, -WRIST.back - step)]))
    .reduce((sum, height) => sum + Math.max(0, height - GATE_STEP), 0)
  return { ...seat, cost: seat.cost + uneven + (walls[0] + walls[1]) * 2 + buried * 4 }
}

/** Local height of the gallery floor above a cleft whose bottom lies at `ground`. */
export const galleryFloor = (ground: number) =>
  Math.max(-DESCENT.longest, Math.min(-DESCENT.shortest, ground + CLEARANCE))
