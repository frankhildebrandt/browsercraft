/** Radii and floor heights of the glass house. Everything turns around the local axis. */
export const HOUSE = {
  /** Radius of the plinth and of the round room inside it. */
  plinth: 9, room: 6,
  /** Floor block of the terrace and the domed hall, and the first row of the dome above the drum. */
  hall: 4, dome: 9,
  /** Half-width of the octagonal drum. */
  drum: 6,
} as const

/** Local row of the plinth's door and of the yard's outer edge. */
export const FRONT = { door: 9, yard: 14 } as const

/** Columns and rows of the opening in the hall's floor for the cascade and the stairs on both sides of it. */
export const WELL = { half: 2, back: -4, front: 0 } as const

/** Whether a column lies in a disc drawn with the roundest outline the grid allows. */
export const inDisc = (radius: number, x: number, z: number) => Math.hypot(x, z) < radius + .5

/** The outermost cells of a disc, joined edge to edge so that a rail on them leaves no gap. */
export function onOutline(radius: number, x: number, z: number) {
  if (!inDisc(radius, x, z)) return false
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) if (!inDisc(radius, x + dx, z + dz)) return true
  return false
}

/** Half-length of an octagon's four straight sides, where the ribs stand. */
export const side = (half: number) => Math.ceil(half / 2)

/** Whether a column lies in an octagon of the given half-width. A negative half-width is an empty octagon. */
export const inOctagon = (half: number, x: number, z: number) =>
  Math.max(Math.abs(x), Math.abs(z)) <= half && Math.abs(x) + Math.abs(z) <= half + side(half)

/** Whether a column lies behind the octagon's wall. */
export const insideOctagon = (half: number, x: number, z: number) =>
  [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dz]) => inOctagon(half, x + dx, z + dz))

/** Half-widths of the dome's rows from the drum up to the tip. */
export const profiles = {
  Knospe: [6, 6, 6, 5, 5, 5, 4, 4, 3, 2, 1],
  Zwiebel: [6, 7, 7, 7, 6, 6, 5, 4, 3, 2, 2, 1, 1],
} as const
export type Profile = keyof typeof profiles

/** Row of the dome that closes over a column of the hall. */
export function closingRow(profile: readonly number[], x: number, z: number) {
  return profile.findIndex((half, row) => !insideOctagon(half, x, z) || !insideOctagon(profile[row + 1] ?? -1, x, z))
}
