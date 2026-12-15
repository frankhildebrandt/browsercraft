/**
 * Eaves of the great roof, the row in which a gablet stands on the hips, the loft under the rear half and the
 * navigators' court towards the sea. The eaves hang at `eave`, two clear blocks above the floor.
 */
export const ROOF = { half: 9, back: -17, front: 8, eave: 3, hip: 5 } as const
export const LOFT = { half: 4, back: -12, front: -7, floor: 5 } as const
export const COURT = { radius: 9, compass: 10 } as const

/** The rows that carry a rafter and a star batten, counted from the sea. */
export const STAR_ROWS = [1, -2, -5, -8, -11] as const
/** Battens under the crown run from side to side, those over the seats along the eaves. */
export const BATTEN = { crown: 8, eave: 4, eaveX: 6 } as const

export type RoofEnd = 'Vollwalm' | 'Giebelluke'

/** How many rows a cell lies inside the nearer gable eave. */
export const endRow = (z: number) => Math.min(z - ROOF.back, ROOF.front - z)

/** Courses above the eave over a column: hips at both ends, or a saddle standing on the lowest hip courses. */
export function roofCourse(x: number, z: number, end: RoofEnd) {
  const side = ROOF.half - Math.abs(x), row = endRow(z)
  return end === 'Giebelluke' && row >= ROOF.hip ? side : Math.min(side, row)
}

/** Height of the thatch over a column. Everything below it is free for the frame. */
export const roofY = (x: number, z: number, end: RoofEnd) => ROOF.eave + roofCourse(x, z, end)
