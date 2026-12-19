import { noise } from '../../../../noise'

/** The larger half stands on its side with the cut towards local +Z; the house fills its hollow. */
export const HOUSE = { x: -6, y: 8, z: -5, radius: 12, cut: 0, floor: 3, loft: 8 } as const
/** The smaller half lies on its back like a bowl and dips towards the house. */
export const BATH = { x: 12, y: 5, z: 6, radius: 8.5, water: 3 } as const
export const PAD = { halfWidth: 20, halfLength: 17, blend: 5 } as const

/** Thickness of the layers from the weathered crust inwards to the crystals. */
export const layers = { crust: 1.6, chalk: 2.5, band: 3.4, crystal: 4.4 } as const

/** Depth of a cell below the uneven surface of a half with its middle at `x`, `y`, `z`. */
export function depthIn(half: { x: number; y: number; z: number; radius: number }, x: number, y: number, z: number) {
  const bump = (noise(x / 3 + y, z / 3 - y / 2, 41) - .5) * 1.8
  return half.radius + bump - Math.hypot(x - half.x, y - half.y, z - half.z)
}

/** Whether a cell lies below the dipping cut of the smaller half. */
export const belowCut = (x: number, y: number) => (y - BATH.y) * .95 - (x - BATH.x) * .3 <= .5
