import { Block as B } from '../../../../block-ids'

/** Radius of the stage at local height 0; five terraces rise from it to the rim. */
export const STAGE = 5.5
export const TIERS = 5
export const TIER_DEPTH = 3
export const TIER_RISE = 2
export const RIM = STAGE + TIERS * TIER_DEPTH
export const RISE = TIERS * TIER_RISE
/** Outer radius of the loose ground that blends the rim into the crater. */
export const SHOULDER = 25
/** Half width of the levelled crater floor; its blend follows the terraces so that the distant mesh stays below them. */
export const GRADE = 7
/** Middle of the receiver stone above the stage, the focus of all terraces. */
export const FOCUS = 15

export const masonry = { Basalt: B.BasaltBricks, Schiefer: B.SlateAshlar, Kryptenstein: B.CryptMasonry }
export const ivory = B.MoonIvory

/** Height of the terrace at a distance from the axis. */
export const terrace = (radius: number) =>
  radius <= STAGE ? 0 : TIER_RISE * Math.min(TIERS, Math.ceil((radius - STAGE) / TIER_DEPTH))
