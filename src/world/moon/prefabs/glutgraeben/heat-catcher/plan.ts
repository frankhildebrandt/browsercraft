/**
 * The turbine hall lies along local X under a barrel vault; `axis` is the row below its crown. The crew enters at
 * column `door`, visitors from the station at column `service` in the back wall.
 */
export const HALL = { west: -10, east: 6, axis: -2, half: 5, door: -4, service: -6 } as const
export const FRONT = HALL.axis + HALL.half

/** A shaft into hot rock, where the pipes fetch their heat. */
export const BORE = { x: -13, z: 9, half: 4, depth: 8 } as const

/** The control room stands on stilts beside the door; `floor` is its deck. */
export const CABIN = { left: 2, right: 8, back: 5, front: 10, floor: 4 } as const

/** Height of the vault above a row of the hall, counted from its axis. */
export const vault = (row: number) => row > HALL.half ? 4 : 3 + Math.floor(Math.sqrt((HALL.half + .5) ** 2 - row * row))
