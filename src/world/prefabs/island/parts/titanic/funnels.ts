import { Block as B } from '../../../../block-ids'
import { AIR, Toward, type ShipCanvas } from './canvas'
import { Deck, funnelStations } from './frame'
import { FUNNEL_TOP, funnelRake } from './machinery-plan'

const BLACK_TOP = FUNNEL_TOP - 5
/** Half breadth of the uptake casing that carries each funnel through the passenger decks. */
export const CASING = 2
export const CASING_REACH = 3

const around = [-1, 0, 1].flatMap(dx => [-1, 0, 1].map(ds => [dx, ds] as const))

/**
 * Distance class of a cell in the oval funnel section: 0 inside, 1 on the plating, 2 outside. Plating also
 * fills the corners of the oval, so every course is joined face to face and carries the raked course above it.
 */
function ring(x: number, ds: number) {
  const inside = (px: number, ps: number) => (px / 2.7) ** 2 + (ps / 3.8) ** 2 <= 1
  if (!inside(x, ds)) return 2
  return around.every(([dx, dds]) => inside(x + dx, ds + dds)) ? 0 : 1
}

/** One raked funnel in White Star buff with a black top, closed by a grating round the smoke outlet. */
function funnel(c: ShipCanvas, centre: number, crown: number) {
  for (let y = Deck.roof; y <= FUNNEL_TOP; y++) {
    const s = centre + funnelRake(y)
    for (let ds = -4; ds <= 4; ds++) for (let x = -3; x <= 3; x++) {
      const zone = ring(x, ds)
      if (zone === 2) continue
      const lid = y === FUNNEL_TOP - 1 && zone === 0
      c.set(x, y, s + ds, zone === 1 ? y > BLACK_TOP ? B.HullPlate : B.FunnelPlate : lid ? B.SteelGrating : AIR)
    }
    if (y === Deck.roof + 8 || y === BLACK_TOP) for (const x of [-3, 3]) c.set(x, y, s, B.HullPlate)
  }
  c.set(0, FUNNEL_TOP - 1, centre + funnelRake(FUNNEL_TOP - 1), crown)
}

/** The steel trunk below a funnel, from the boiler room deckhead to the boat-deck house. */
function uptake(c: ShipCanvas, centre: number, bottom: number) {
  c.fill(-CASING, bottom, centre - CASING_REACH, CASING, Deck.roof - 1, centre + CASING_REACH, B.WhiteStrake)
  c.fill(1 - CASING, bottom, centre - CASING_REACH + 1, CASING - 1, Deck.roof, centre + CASING_REACH - 1, AIR)
}

/**
 * Raise the four funnels. `smoking` tells for each whether its boilers are under steam; the fourth is a
 * ventilator for the engine rooms and galleys and never smokes.
 */
export function raiseFunnels(c: ShipCanvas, smoking: readonly boolean[]) {
  funnelStations.forEach((centre, index) => {
    uptake(c, centre, index === 3 ? Deck.E : Deck.F)
    funnel(c, centre, B.FunnelCrown + Number(smoking[index] ?? false))
  })
}

/** Truck of the foremast; the mainmast ends two blocks lower. */
export const MASTHEAD = FUNNEL_TOP + 8

const mastRake = (y: number, foot: number) => Math.floor((y - foot) / 16)

/** A pole mast raked aft, in the same buff as the funnels. Each step of the rake overlaps the length below it. */
function mast(c: ShipCanvas, s: number, foot: number, top: number) {
  for (let y = foot; y <= top; y++) {
    c.set(0, y, s + mastRake(y, foot), B.FunnelPlate)
    if (y > foot) c.set(0, y, s + mastRake(y - 1, foot), B.FunnelPlate)
  }
}

/** Foremast with the crow's nest and its bell, and the mainmast abaft the fourth funnel. */
export function stepMasts(c: ShipCanvas, nestClue: number) {
  const fore = 36, foot = Deck.B + 1, nest = foot + 14
  mast(c, fore, foot, MASTHEAD)
  c.fill(-1, nest, fore - 2, 1, nest, fore - 1, B.SteelGrating)
  for (const x of [-1, 1]) c.fill(x, nest + 1, fore - 2, x, nest + 1, fore - 1, B.WhiteStrake)
  c.fill(-1, nest + 1, fore - 3, 1, nest + 1, fore - 3, B.WhiteStrake)
  c.fill(0, foot, fore - 1, 0, nest + 1, fore - 1, c.facing(B.IronLadder, Toward.aft))
  c.set(1, nest + 2, fore - 3, B.ShipBell)
  c.set(-1, nest + 2, fore - 3, nestClue)
  mast(c, 214, Deck.A + 1, MASTHEAD - 2)
}
