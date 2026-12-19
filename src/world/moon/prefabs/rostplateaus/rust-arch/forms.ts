import type { Vec3 } from '../../../../grid'
import { noise } from '../../../../noise'

/** Whether the wind has left a cell standing; `grain` is a slow irregularity between -1 and 1. */
type Form = (x: number, y: number, z: number, grain: number) => boolean

const ellipsoid = ([x, y, z]: Vec3, [rx, ry, rz]: Vec3) => Math.hypot(x / rx, y / ry, z / rz)

/** A freestanding arch, stout at the feet and worn thin at one shoulder. */
const windArch: Form = (x, y, z, grain) => {
  const angle = Math.atan2(Math.max(0, y) / 1.35, x)
  const ring = Math.hypot(x, Math.max(0, y) / 1.35) - 6.2
  const girth = 2.9 - 1.5 * Math.sin(angle) + .5 * Math.cos(angle) + grain * .7
  return Math.hypot(ring, (z + Math.sin(angle * 2)) * .85) < girth
}

/** A broad cap on a waist that blowing sand has ground away. */
const mushroom: Form = (x, y, z, grain) => {
  const waist = 1.5 + ((y - 4.5) / 3.2) ** 2 * .9
  const stem = y <= 8 && Math.hypot(x, z) < waist + grain * .5
  const cap = y >= 8 && ellipsoid([x - 1, y - 8, z], [6.6, 4, 5.6]) < 1 + grain * .13
  const lip = y === 7 && Math.abs(Math.hypot(x - 1, z) - 4.4 - grain) < .7
  return stem || cap || lip
}

/** Lean of the balanced boulder as sine and cosine, along the dip of its layers. */
export const LEAN = [-.34, .94] as const
/** Height of the boulder's middle and of the row in which it touches its plinth. */
export const BOULDER = 7.6
const CONTACT = 3

/** A long boulder tips on the few blocks in which it touches a low plinth and hangs far over both ends. */
const balanced: Form = (x, y, z, grain) => {
  if (y < CONTACT) return Math.hypot(x * .75, z) < 3.8 - y * .35 + grain * .4
  if (y === CONTACT) return Math.abs(x) + Math.abs(z) < 2
  const dy = y - BOULDER, [sin, cos] = LEAN
  return ellipsoid([x * cos + dy * sin, dy * cos - x * sin, z], [7.6, 3.9, 4.2]) < 1 + grain * .08
}

export const forms = { Windbogen: windArch, Pilzfelsen: mushroom, Wackelstein: balanced } satisfies Record<string, Form>

/** Slow irregularity of the rock, different for each site. */
export const grainOf = (x: number, y: number, z: number, seed: number) =>
  noise((x + y * .7) / 3.1, (z - y * .6) / 3.1, seed) * 2 - 1
