import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { stoneApproach } from '../entrance-steps'

/** The plateau lies on block row `top`; `slope` rings step down from it, one block out and one block down each. */
export const WARFT = { halfX: 13.5, halfZ: 11.5, top: 3, slope: 5, revetment: 3 } as const
/** Feet height on the plateau. */
export const YARD = WARFT.top + 1

/** Blocks kept free around the pond, and how far it reaches from the middle of the warft. */
const POND = { halfX: 3, z0: 1, z1: 6 } as const

/** Number of the slope ring a column belongs to: 0 on the plateau, undefined beyond the foot of the mound. */
export function moundRing(x: number, z: number) {
  for (let ring = 0; ring <= WARFT.slope; ring++) {
    if ((x / (WARFT.halfX + ring)) ** 4 + (z / (WARFT.halfZ + ring)) ** 4 <= 1) return ring
  }
}

/** Rounded pond outline: the corner columns stay bank. */
export const inPond = (x: number, z: number) => Math.abs(x) <= POND.halfX && z >= POND.z0 && z <= POND.z1 &&
  !(Math.abs(x) === POND.halfX && (z === POND.z0 || z === POND.z1))

/** The middle of the pond is two blocks deep, its rim one. */
const deepPond = (x: number, z: number) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dz]) => inPond(x + dx, z + dz))

/**
 * Heap the warft up from clay: a rounded plateau with turf on it, a slope on every side and a revetment along
 * its foot that follows the terrain down.
 */
export function warftMound(p: PrefabBuilder, { foot }: { foot: number }) {
  const reachX = Math.ceil(WARFT.halfX) + WARFT.slope, reachZ = Math.ceil(WARFT.halfZ) + WARFT.slope
  for (let x = -reachX; x <= reachX; x++) for (let z = -reachZ; z <= reachZ; z++) {
    const ring = moundRing(x, z)
    if (ring === undefined) continue
    const top = WARFT.top - ring
    // Where the marsh already stands higher than the slope, the mound runs out into it.
    if (p.ground(x, z) > top) continue
    p.post(x, top, z, ring >= WARFT.revetment ? foot : B.Silt)
    if (ring < WARFT.revetment) p.cell(x, top, z, B.Meadow)
  }
  p.place(flight => stoneApproach(flight, 0, { tread: B.BrickStairs, footing: B.Shale }), [0, WARFT.top, Math.floor(WARFT.halfZ) + 1], undefined)
}

/**
 * The fething, a rainwater pond for the cattle in the middle of the plateau. Clay below and turf all around hold
 * the water; water chestnuts float on it and a worn stone marks the drawing place.
 */
export function fething(p: PrefabBuilder) {
  const { halfX, z0, z1 } = POND, { top } = WARFT
  for (let x = -halfX; x <= halfX; x++) for (let z = z0; z <= z1; z++) {
    if (!inPond(x, z)) {
      if (z === z0) p.cell(x, YARD, z, B.Reeds)
      continue
    }
    const depth = deepPond(x, z) ? 2 : 1
    p.cell(x, top - depth, z, B.Mud)
    p.box(x, top - depth + 1, z, x, top, z, B.Water)
  }
  for (const [x, z] of [[-2, 2], [-1, 3], [-2, 4], [2, 5], [1, 2]]) p.cell(x, YARD, z, p.palette.food.block)
  p.box(-1, top, z1 + 1, 1, top, z1 + 1, B.Shale)
  p.workspot('water', 0, z1 + 1, [0, z1], YARD)
}

/** Shell-gravel paths from the steps around the pond to the long house and to both small buildings. */
export function shellPaths(p: PrefabBuilder) {
  const { halfX, z0, z1 } = POND, { top } = WARFT
  for (let x = -halfX - 1; x <= halfX + 1; x++) for (let z = z0 - 1; z <= z1 + 1; z++) {
    const rim = Math.abs(x) === halfX + 1 || z === z0 - 1 || z === z1 + 1
    if (rim) p.cell(x, top, z, B.ShellGravel)
  }
  p.box(-1, top, z1 + 2, 1, top, Math.floor(WARFT.halfZ), B.ShellGravel)
  p.box(-1, top, -1, 1, top, z0 - 2, B.ShellGravel)
  for (const side of [-1, 1]) p.box(side * (halfX + 2), top, z0 + 3, side * (halfX + 3), top, z0 + 4, B.ShellGravel)
}
