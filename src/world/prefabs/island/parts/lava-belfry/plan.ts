import type { PrefabBuilder } from '../../prefab-builder'

/** Level of the solidified stream inside the ruin and on every path across it. The old floor lies at local zero. */
export const STREAM = 5
/** Wall lines of the buried nave. */
export const NAVE = { half: 6, back: -9, front: 9 } as const
/** Both towers flank the front: distance of their axis from the nave's, their local Z and half-width. */
export const TOWER = { x: 10, z: 7, half: 3, belfry: 16, eaves: 22 } as const
/** The free-standing niche wall behind the broken back of the nave. */
export const NICHE_WALL = { half: 4, back: -13, front: -12 } as const

export type Helm = 'Ziegelkappe' | 'Schieferhelm' | 'Offener Glockenstuhl'

export interface Ruin {
  readonly plaster: number
  readonly helm: Helm
  /** Local X side of the surviving tower; the stump stands on the other one. */
  readonly side: 1 | -1
}

/** Stair or wedge state rising towards +Z, -X, -Z or +X (0 to 3), mirrored along with a ruin whose tower stands left. */
export function rising(p: PrefabBuilder, bearing: number, side: 1 | -1) {
  return (p.rotation + (side < 0 && bearing % 2 ? bearing + 2 : bearing)) % 4
}
