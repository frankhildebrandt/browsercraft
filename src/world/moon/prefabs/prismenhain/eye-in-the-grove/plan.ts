import { inDisc } from '../../../../prefabs/island/parts/glass-bud/plan'

/** The upright ring: height of its centre, its outer and inner radius and its middle row. */
export const RING = { y: 18, radius: 15, inner: 12, z: -10 } as const
/** Radius of the pupil's frame and of the lens inside it. */
export const PUPIL = { frame: 6, lens: 3 } as const
/** The round chamber behind the pupil. Its floor lies four blocks below the axis. */
export const BULB = { radius: 8, z: RING.z - 8, floor: RING.y - 4 } as const
/** The stair climbs one block per row from this row towards the back. */
export const STAIR_FOOT = -4
/** The prism on the floor where the beam lands; all bands spread from here. */
export const PRISM = { y: 3, z: 2 } as const
/** Distance of the niches from the prism and the angle between two neighbours. */
export const FAN = { reach: 17, step: 26 * Math.PI / 180 } as const
/** Radius of the paved court round the prism and its last row towards the visitor. */
export const COURT = FAN.reach + 3
export const FRONT = PRISM.z + COURT

/** Height of the stair block in a row of the flight. */
export const stairHeight = (z: number) => STAIR_FOOT - z
/** The row of the chamber floor behind the last tread. */
export const LANDING = STAIR_FOOT - BULB.floor - 1

/** Distance from the axis of the eye in its upright plane. */
export const radial = (x: number, y: number) => Math.hypot(x, y - RING.y)

/** Distance from the middle of the chamber. */
export const fromBulb = (x: number, y: number, z: number) => Math.hypot(x, y - RING.y, z - BULB.z)

/** Middle of a niche, counted from -3 on the left to 3 on the right. */
export function nicheAt(index: number) {
  const angle = index * FAN.step
  return { x: Math.round(Math.sin(angle) * FAN.reach), z: PRISM.z + Math.round(Math.cos(angle) * FAN.reach) }
}

/** Whether the paved court covers a column. */
export const onCourt = (x: number, z: number) => z >= STAIR_FOOT && inDisc(COURT, x, z - PRISM.z)
