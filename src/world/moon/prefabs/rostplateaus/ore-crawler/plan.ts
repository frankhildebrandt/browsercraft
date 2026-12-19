import { Block as B } from '../../../../block-ids'

/** Rows of the hull from the tail gate to the bow, as if the crawler stood level. */
export const STERN = -8
export const BOW = 16
/** Bulkheads between engine room, ore hold and forepeak. */
export const BULKHEADS = [3, 10] as const
/** Floor blocks of both decks and of the roof over the quarters. */
export const LOWER = 5
export const UPPER = 10
export const ROOF = 15
/** Half widths of the hull between the tracks and of the deck that overhangs them. */
export const HULL = 5
export const DECK = 7

/** Paint of the expedition with its stripe. */
export interface Paint { readonly plate: number; readonly stripe: number }

export const paints = {
  Ockergelb: { plate: B.FunnelPlate, stripe: B.WhiteStrake },
  Weiß: { plate: B.WhiteStrake, stripe: B.FunnelPlate },
  Petrol: { plate: B.RayCopper, stripe: B.WhiteStrake },
} satisfies Record<string, Paint>
