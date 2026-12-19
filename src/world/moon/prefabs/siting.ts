/** Natural ground height at an offset from a candidate anchor, in world axes. */
type Relief = (dx: number, dz: number) => number

/** The floor height at a candidate, its cost against other candidates and the bearing the terrain asks for. */
export interface Seat { readonly y: number; readonly cost: number; readonly facing?: number }
export type Siting = (relief: Relief) => Seat | undefined

/** World direction of local +Z for each quarter turn. */
export const bearings = [[0, 1], [-1, 0], [0, -1], [1, 0]] as const

function probes(relief: Relief, reach: number) {
  const heights: number[] = []
  for (let z = -2; z <= 2; z++) for (let x = -2; x <= 2; x++) {
    heights.push(relief(Math.round(x * reach / 2), Math.round(z * reach / 2)))
  }
  return heights.sort((a, b) => a - b)
}

/** Added to rough ground, which is used only when nothing better is left. */
export const LAST_RESORT = 1000
/** Added to ground nobody can walk to, so that even rough ground within reach comes first. */
export const UNREACHABLE = 2 * LAST_RESORT

/** The calmest open ground, at its median height; rougher relief than `maxRelief` remains a last resort. */
export const plain = (reach: number, maxRelief: number): Siting => relief => {
  const heights = probes(relief, reach)
  const cost = heights[heights.length - 1] - heights[0]
  return { y: heights[heights.length >> 1], cost: cost <= maxRelief ? cost : cost + LAST_RESORT }
}

/** A cleft between two banks of similar height; local Z crosses it and local 0 is the higher bank. */
export const cleft = (halfSpan: number, depth: number): Siting => relief => {
  const seats = [0, 1].flatMap(facing => {
    const [x, z] = bearings[facing]
    const near = relief(x * halfSpan, z * halfSpan), far = relief(-x * halfSpan, -z * halfSpan)
    const drop = Math.min(near, far) - relief(0, 0), tilt = Math.abs(near - far)
    return drop >= depth && tilt <= 3 ? [{ y: Math.max(near, far), cost: tilt * 2 - drop, facing }] : []
  })
  return seats.sort((a, b) => a.cost - b.cost)[0]
}

/** Firm ground behind an edge; local +Z looks out over a fall of at least `drop` blocks. */
export const overlook = (reach: number, drop: number): Siting => relief => {
  const y = relief(0, 0)
  const seats = bearings.flatMap(([x, z], facing) => {
    const behind = Math.abs(relief(-x * reach, -z * reach) - y)
    const fall = y - relief(x * (reach + 6), z * (reach + 6))
    return behind <= 3 && fall >= drop ? [{ y, cost: behind * 2 - fall, facing }] : []
  })
  return seats.sort((a, b) => a.cost - b.cost)[0]
}
