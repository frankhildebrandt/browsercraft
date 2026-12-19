import { smoothstep } from 'slop3.js/animation/interpolation'
import type { LunarPad } from './lunar-prefab'
import { bearings } from './siting'

export interface Footprint { readonly minX: number; readonly maxX: number; readonly minZ: number; readonly maxZ: number }
/** A levelled rectangle in world axes whose edge blends into the natural ground. */
export interface GradedPad {
  readonly x: number
  readonly y: number
  readonly z: number
  readonly halfX: number
  readonly halfZ: number
  readonly blend: number
}
interface Anchor { readonly x: number; readonly y: number; readonly z: number; readonly facing: number }

/** Horizontal distance from a point to a footprint, 0 inside it. */
export const apart = ({ minX, maxX, minZ, maxZ }: Footprint, x: number, z: number) =>
  Math.hypot(Math.max(0, minX - x, x - maxX), Math.max(0, minZ - z, z - maxZ))

/** Level the ground under a site; outside the blend it stays as it is. */
function graded({ x, y, z, halfX, halfZ, blend }: GradedPad, px: number, pz: number, height: number) {
  const distance = apart({ minX: x - halfX, maxX: x + halfX, minZ: z - halfZ, maxZ: z + halfZ }, px, pz)
  return distance >= blend ? height : Math.round(y + (height - y) * smoothstep(0, blend, distance))
}

/** The ground after all pads, given its natural height. */
export const levelled = (pads: readonly GradedPad[], x: number, z: number, natural: number) =>
  pads.reduce((height, pad) => graded(pad, x, z, height), natural)

/** Lay out a local pad in world axes at its site. */
export function laidOut({ halfWidth, halfLength, blend, ahead = 0, aside = 0 }: LunarPad, { x, y, z, facing }: Anchor): GradedPad {
  const [dx, dz] = bearings[facing], [sx, sz] = bearings[(facing + 3) % 4], across = facing % 2 === 1
  return {
    x: x + dx * ahead + sx * aside, y, z: z + dz * ahead + sz * aside, blend,
    halfX: across ? halfLength : halfWidth, halfZ: across ? halfWidth : halfLength,
  }
}

export const footprint = ({ x, z, halfX, halfZ, blend }: GradedPad): Footprint =>
  ({ minX: x - halfX - blend, maxX: x + halfX + blend, minZ: z - halfZ - blend, maxZ: z + halfZ + blend })
