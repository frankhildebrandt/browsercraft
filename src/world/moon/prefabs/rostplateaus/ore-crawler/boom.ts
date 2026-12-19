import { Block as B } from '../../../../block-ids'
import type { Vec3 } from '../../../../grid'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { sculpt } from '../../drawing/sculpt'
import { limb } from '../limbs'
import { treads } from './hull'
import { BOW, LOWER, ROOF, STERN, UPPER, type Paint } from './plan'
import { sinkAt, type TiltedBuilder } from './tilted-builder'

/** Last row of the catwalk and the row of the cutting head's axle. */
const CATWALK_END = BOW + 9
const AXLE = BOW + 14
const PEAK: Vec3 = [0, ROOF + 10, 3]

/** A latticed boom with a grated catwalk reaches out over the fall. */
export function boom(p: TiltedBuilder, { plate }: Paint) {
  p.box(-1, LOWER, BOW + 1, 1, LOWER, CATWALK_END, B.SteelGrating)
  treads(p, [-1, 1], LOWER, [BOW + 1, CATWALK_END])
  for (const x of [-2, 2]) {
    p.box(x, LOWER, BOW + 1, x, LOWER, AXLE, plate)
    p.box(x, LOWER + 4, BOW + 1, x, LOWER + 4, CATWALK_END, plate)
    for (let z = BOW + 1; z <= CATWALK_END; z++) {
      const wave = Math.abs((z - BOW - 1) % 6 - 3)
      p.cell(x, LOWER + 1, z, B.IronBridgeGuard)
      p.cell(x, LOWER + 1 + wave, z, B.EngineCasting)
    }
  }
  p.box(-1, LOWER + 4, CATWALK_END, 1, LOWER + 4, CATWALK_END, plate)
  p.cell(0, LOWER + 3, CATWALK_END, B.HangingLantern)
}

/**
 * Two legs lean together above the deck; stays run from their peak to the boom and back to the stern. Their ends
 * follow the tilt, but they are drawn upright so that no drop in the tilt cuts a straight stay in two.
 */
export function gantry(p: PrefabBuilder, { stripe }: Paint) {
  const line = (a: Vec3, b: Vec3, radius: number, block: number) => {
    const rise = a[1] - sinkAt(a[2]), fall = b[1] - sinkAt(b[2]) - rise
    limb(p, t => [a[0] + (b[0] - a[0]) * t, rise + fall * t, a[2] + (b[2] - a[2]) * t], () => radius, () => block)
  }
  for (const side of [-1, 1]) {
    const peak: Vec3 = [side * 2, PEAK[1], PEAK[2]]
    line([side * 6, UPPER + 1, 8], peak, .8, stripe)
    line([side * 6, ROOF + 1, -1], peak, .8, stripe)
    line(peak, [side * 2, LOWER + 5, CATWALK_END], .4, B.IronFence)
    line(peak, [side * 5, ROOF + 1, STERN + 1], .4, B.IronFence)
  }
  const top = PEAK[1] - sinkAt(PEAK[2])
  p.box(-2, top, PEAK[2], 2, top, PEAK[2], B.EngineCasting)
  p.box(0, top + 1, PEAK[2], 0, top + 2, PEAK[2], B.IronFence)
  p.cell(0, top + 3, PEAK[2], B.SeaBeacon)
}

/** A wheel with eight buckets; it keeps its round shape although the boom is tilted. */
function bucketWheel(p: PrefabBuilder, axle: number, bucket: number) {
  sculpt(p, [-1, axle - 6, AXLE - 6], [1, axle + 6, AXLE + 6], (x, y, z) => {
    const dy = y - axle, dz = z - AXLE, r = Math.hypot(dy, dz)
    const beat = Math.cos(Math.atan2(dy, dz) * 8)
    if (r > 4.5) return r < 6.2 && beat > .35 ? bucket : undefined
    if (r > 3.4) return B.HullPlate
    return r < 1.5 || (!x && Math.abs(beat) > .9) ? B.EngineCasting : undefined
  })
}

/** A studded drum across the boom, as wide as the crawler's hull. */
function millingDrum(p: PrefabBuilder, axle: number, tooth: number) {
  sculpt(p, [-6, axle - 4, AXLE - 4], [6, axle + 4, AXLE + 4], (x, y, z) => {
    const dy = y - axle, dz = z - AXLE, r = Math.hypot(dy, dz)
    const stud = Math.cos(Math.atan2(dy, dz) * 6 + x * 1.1) > .5
    if (r > 3.2) return r < 4.3 && stud ? tooth : undefined
    return Math.abs(x) === 6 ? B.EngineCasting : x % 4 ? B.HullPlate : B.BoilerShell
  })
}

type CuttingHead = (p: PrefabBuilder, axle: number, edge: number) => void

export const cuttingHeads = { Schaufelrad: bucketWheel, Fräswalze: millingDrum } satisfies Record<string, CuttingHead>

/** Hang the chosen head between the ends of the boom. */
export function cuttingHead(p: PrefabBuilder, head: CuttingHead, { plate }: Paint) {
  const axle = LOWER - sinkAt(AXLE)
  head(p, axle, plate)
  p.box(-2, axle, AXLE, 2, axle, AXLE, B.EngineCasting)
}
