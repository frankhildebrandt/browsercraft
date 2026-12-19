import type { PrefabBuilder } from '../../../prefabs/island/prefab-builder'
import { sculpt } from '../drawing/sculpt'

/** A point on the axis of a limb, in fractions of a block, and the radius of its round section there. */
export type Joint = readonly [x: number, y: number, z: number, radius: number]

/** Whether a cell lies in the round bar between two joints, whose radius passes evenly from one to the other. */
function inBar(from: Joint, to: Joint, x: number, y: number, z: number) {
  const [dx, dy, dz, taper] = to.map((v, i) => v - from[i])
  const along = (x - from[0]) * dx + (y - from[1]) * dy + (z - from[2]) * dz
  const t = Math.min(1, Math.max(0, along / (dx * dx + dy * dy + dz * dz)))
  return Math.hypot(x - from[0] - dx * t, y - from[1] - dy * t, z - from[2] - dz * t) < from[3] + taper * t
}

/** Whether a cell lies in a limb. */
export const inLimb = (joints: readonly Joint[], x: number, y: number, z: number) =>
  joints.some((to, i) => i > 0 && inBar(joints[i - 1], to, x, y, z))

/** Carve a smooth round limb along its joints. From a radius of .9 upwards all its cells share faces. */
export function limb(p: PrefabBuilder, joints: readonly Joint[], block: number) {
  for (const [i, to] of joints.slice(1).entries()) {
    const from = joints[i], reach = Math.max(from[3], to[3])
    const low = (axis: 0 | 1 | 2) => Math.floor(Math.min(from[axis], to[axis]) - reach)
    const high = (axis: 0 | 1 | 2) => Math.ceil(Math.max(from[axis], to[axis]) + reach)
    sculpt(p, [low(0), low(1), low(2)], [high(0), high(1), high(2)], (x, y, z) => inBar(from, to, x, y, z) ? block : undefined)
  }
}
