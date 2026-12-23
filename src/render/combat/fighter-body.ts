import type { FighterRef } from '../../game/combat/fighter'
import type { Vec3 } from '../../world/grid'

/** Where a fighter is drawn right now, for everything that starts at it, hits it or clings to it. */
export interface FighterBody {
  readonly feet: Vec3
  readonly height: number
  readonly radius: number
  /** Heading as in a pose: 0 looks along -Z. */
  readonly yaw: number
  /** Places spells gather at and shots start from, the weapon hand first. */
  readonly hands: readonly Vec3[]
  /** Seen through its own eyes, so what glows in its hands is right before the view. */
  readonly inside?: true
}

export type BodyOf = (fighter: FighterRef) => FighterBody | undefined

/** The place `share` of the way from the feet to the head of a fighter. */
export const heightOf = ({ feet: [x, y, z], height }: FighterBody, share = .55): Vec3 => [x, y + height * share, z]
