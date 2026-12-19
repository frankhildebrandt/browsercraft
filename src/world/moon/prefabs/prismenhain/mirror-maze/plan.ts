import { REACH, type Cell } from './maze'

/** Paths are two blocks wide with one block of wall between them. */
const PITCH = 3
/** First and last column of the outer walls. The middle of the maze lies between columns 0 and 1. */
export const WEST = -REACH * PITCH - 1
export const EAST = REACH * PITCH + 2

/** The cell that owns a path column; wall columns belong to the cell after them. */
export const cellOf = (column: number) => Math.floor((column + 1) / PITCH)
export const isWall = (column: number) => (column - WEST) % PITCH === 0

/** First path column and row of a cell. */
export const corner = ([x, z]: Cell) => [x * PITCH, z * PITCH] as const

/** The tower beside the entrance: its middle, the half-width of its shaft and the height of its platform. */
export const TOWER = { x: 8, z: EAST + 5, half: 3, top: 13 } as const
export const FRONT = TOWER.z + 4
