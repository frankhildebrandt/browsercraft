import type { PrefabBuilder } from '../../prefab-builder'

/**
 * Plan of the echo wall. The mirror opens towards -Z, over the hollow; its struts and the public approach lie
 * on the +Z side, where the dune rises. `u` runs along the wall from its middle towards the listening dish.
 */
export const MIRROR = { apex: 1, radius: 17, top: 9, bay: 4, spacing: 3 } as const
/** Rows of floor in front of the wall ends and behind the struts. */
export const PLAN = { front: -9, back: 8, gap: 2 } as const
/** The block with the call chamber below the listening dish. */
export const DISH = { half: 4, top: 2, front: -2, back: 4, floor: -2 } as const
/** The disc itself: eleven rows, wider than its block and one row clear of it, with the rim at local Z `rim`. */
export const DISC = { radius: 5, foot: DISH.top + 2, rim: -1 } as const

/**
 * How far the face steps forward from the deepest row, lowest row first. The foot reaches out like the lower half of
 * a bowl, the top row is a narrow cornice.
 */
const lip = [2, 1, 1, 0, 0, 0, 0, 0, 1] as const

export interface EchoPlan {
  /** Half the chord of the wall. */
  readonly half: number
  /** Local X direction from the wall to the dish. */
  readonly side: -1 | 1
}

/** Local X of a position along the wall; the whole plan stays centred over the anchor. */
export const along = ({ side }: EchoPlan, u: number) => side * (u - 6)
/** Middle of the dish on the wall's axis. */
export const dishAxis = ({ half }: EchoPlan) => half + PLAN.gap + DISH.half + 1

/** Local Z of the deepest row of the mirror face at `u`. */
export const faceAt = (u: number) => MIRROR.apex - Math.round(MIRROR.radius - Math.sqrt(MIRROR.radius ** 2 - u ** 2))
/** Local Z of the rear of the wall, three blocks behind its face. */
export const rearAt = (u: number) => faceAt(u) + 3
/** Foremost local Z of the wall at `u` in row `y`. */
export const skinAt = (u: number, y: number) => faceAt(u) - lip[y - 1]
/** Next to the point at half the radius where a spherical mirror gathers sound, clear of the forecourt's curb. */
export const FOCUS = MIRROR.apex - Math.floor(MIRROR.radius / 2) + 1

/**
 * Quarter turn of a stair or roof block that shows its full upright side to the hollow. Such blocks let daylight
 * through, so overhanging rows built from them do not darken the faces below.
 */
export const facingHollow = (p: PrefabBuilder) => (p.rotation + 2) % 4
/** Quarter turn of a stair or pitch that rises along the wall, towards the dish for a positive `du`. */
export const risingAlong = (p: PrefabBuilder, { side }: EchoPlan, du: number) => (p.rotation + (side * du > 0 ? 3 : 1)) % 4
