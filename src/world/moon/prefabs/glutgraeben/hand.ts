import { Block } from '../../../block-ids'
import type { PrefabBuilder } from '../../../prefabs/island/prefab-builder'
import { limb, type Joint } from './limb'

/** Skin and nails of a giant's hand. */
export interface HandStone { readonly skin: number; readonly nail: number }
/** Smooth stones without joints, so that the giants look carved and not built. */
export const giantStones = {
  Tuff: { skin: Block.Tuff, nail: Block.Pumice },
  Granit: { skin: Block.Granite, nail: Block.Pumice },
  Bims: { skin: Block.Pumice, nail: Block.SaltCrust },
} satisfies Record<string, HandStone>

interface Hand extends HandStone {
  /** Side of the thumb, seen from the palm with the fingers up. */
  readonly thumb: 1 | -1
  readonly scale: number
}

/** The bones of the palm fan out from the wrist to the knuckles, so that the back shows soft furrows between them. */
const palm: readonly (readonly Joint[])[] = [
  [[2.6, -1, 17, 3.2], [2.6, 5, 17, 3]], [[-2.6, -1, 17, 3.2], [-2.6, 5, 17, 3]],
  [[2.5, 5, 17, 3], [7.5, 12, 16.5, 2.4]], [[1, 5, 17, 3], [2.6, 13.5, 16.8, 2.4]],
  [[-1, 5, 17, 3], [-2.4, 13, 16.8, 2.4]], [[-2.5, 5, 17, 3], [-7.3, 11, 16.5, 2.3]],
  [[3, 4, 16.5, 3], [9, 7.5, 15.5, 2.7]],
]
/** Index, middle, ring and little finger, curling over from the knuckle to a tip that points down. */
const fingers: readonly (readonly Joint[])[] = [
  [[7.5, 12, 16.5, 2.2], [10, 17, 17, 2], [11, 21.5, 14.5, 1.8], [10.5, 22, 10.5, 1.5], [8, 19.5, 6, 1]],
  [[2.6, 13.5, 16.8, 2.2], [3.6, 20, 17.5, 2.1], [4.2, 25.5, 14.5, 1.8], [4.2, 26, 11.5, 1.5], [4, 23, 9, 1]],
  [[-2.4, 13, 16.8, 2.2], [-3.8, 19, 17.5, 2], [-5, 24, 14.5, 1.8], [-5.5, 24.5, 11, 1.5], [-6, 21.5, 8, 1]],
  [[-7.3, 11, 16.5, 2], [-10.3, 15, 16.5, 1.8], [-11.5, 18, 13.5, 1.6], [-11, 17.8, 9.5, 1.3], [-9, 15.5, 5, 1]],
]
const thumbBone: readonly Joint[] = [[9, 7.5, 15.5, 2.5], [14, 9.5, 15.5, 2.2], [17.5, 13.5, 14.5, 1.8], [18, 17, 12.5, 1.2]]
/** Thinner than this a limb falls apart into loose cells. */
const THINNEST = .95

/** The limbs of one hand in their final size and on their final side. */
export function anatomy(thumb: 1 | -1, scale: number) {
  const fit = (joints: readonly Joint[]) => joints.map(([x, y, z, radius]): Joint =>
    [x * thumb * scale, y * scale, z * scale, Math.max(THINNEST, radius * scale)])
  return { palm: palm.map(fit), fingers: fingers.map(fit), thumb: fit(thumbBone) }
}

/** An open hand rising from its wrist at positive Z, the palm and the bent fingertips turned to the local axis. */
export function hand(p: PrefabBuilder, { skin, nail, thumb: side, scale }: Hand) {
  const { palm, fingers, thumb } = anatomy(side, scale)
  for (const bone of palm) limb(p, bone, skin)
  for (const digit of [...fingers, thumb]) {
    nailed(p, digit, nail)
    limb(p, digit, skin)
  }
}

/** A nail lies a little outside the last half of the fingertip; the finger drawn afterwards leaves only its plate. */
function nailed(p: PrefabBuilder, digit: readonly Joint[], nail: number) {
  const [bend, tip] = digit.slice(-2), middle = (i: 0 | 1 | 2 | 3) => (bend[i] + tip[i]) / 2
  const outside = ([x, y, z, radius]: Joint): Joint => [x, y + .7, z + .5, radius]
  limb(p, [outside([middle(0), middle(1), middle(2), middle(3)]), outside(tip)], nail)
}
