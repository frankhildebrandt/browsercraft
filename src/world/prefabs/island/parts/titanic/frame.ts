/** Overall length in blocks; one block is one metre of the 269 m liner. */
export const LENGTH = 269
export const HALF_BEAM = 14
/** Local Z of the stem. Stations count metres aft of it, so the stern lies at `BOW + LENGTH - 1`. */
export const BOW = -134
/** Local Y of the keel plate below the waterline at Y = 0. */
export const KEEL = -10

/**
 * Floor level of each deck. A passenger deck leaves three blocks of headroom, so a lamp can hang from the
 * deckhead with room to walk beneath it. The saloon deck and the machinery spaces are one block taller.
 */
export const Deck = {
  tankTop: -9, orlop: -4, G: 0, F: 4, E: 8, D: 12, C: 17, B: 21, A: 25, boat: 29, roof: 33,
} as const
export type DeckName = keyof typeof Deck

/** Stations where the upper works step: forecastle, well decks, superstructure and poop. */
export const Station = {
  forecastleEnd: 39, bridgeFront: 54, promenadeFront: 57, boatDeckFront: 60,
  boatDeckEnd: 205, promenadeEnd: 211, bridgeDeckEnd: 220, poopStart: 236, sternPost: 259,
} as const

/** Uptake centres of the four funnels, measured from the stem. */
export const funnelStations = [75, 110, 145, 181] as const

/** Transverse watertight bulkheads on the tank top, bow to stern, lettered A to P. */
export const bulkheads = [12, 26, 41, 58, 74, 91, 109, 126, 144, 160, 181, 198, 214, 230, 246] as const

/** Convert a station to the local Z coordinate of the prefab. */
export const station = (s: number) => BOW + s
