export type Cell = readonly [x: number, z: number]

/** Cells count from -REACH to REACH; the court in the middle takes the place of the inner three by three. */
export const REACH = 4
const COURT = 1
/** Cells further out than this sum are cut off, which turns the square into an octagon. */
const CORNER = 6

export const ENTRANCE: Cell = [0, REACH]
const directions: readonly Cell[] = [[1, 0], [0, 1], [-1, 0], [0, -1]]

export const inCourt = ([x, z]: Cell) => Math.max(Math.abs(x), Math.abs(z)) <= COURT
/** The path right round the court. */
export const innermost = ([x, z]: Cell) => Math.max(Math.abs(x), Math.abs(z)) === COURT + 1
export const isPath = ([x, z]: Cell) => Math.max(Math.abs(x), Math.abs(z)) <= REACH && Math.abs(x) + Math.abs(z) <= CORNER && !inCourt([x, z])

const keyOf = ([x, z]: Cell) => `${x},${z}`
/** One name for the border between two neighbours, whichever side it is seen from. */
const border = (a: Cell, b: Cell) => `${a[0] + b[0]},${a[1] + b[1]}`
const neighbours = ([x, z]: Cell) => directions.map(([dx, dz]): Cell => [x + dx, z + dz])

export class Maze {
  private readonly open = new Set<string>()

  /**
   * Dig from the entrance into unvisited neighbours and step back at dead ends until every cell is reached.
   * The court opens towards the neighbour with the longest way from the entrance.
   */
  constructor(roll: (step: number) => number) {
    const visited = new Set([keyOf(ENTRANCE)]), trail: Cell[] = [ENTRANCE]
    let goal = ENTRANCE, longest = 0
    for (let step = 0; trail.length; step++) {
      const here = trail[trail.length - 1]
      if (trail.length > longest && neighbours(here).some(inCourt)) {
        goal = here
        longest = trail.length
      }
      const fresh = neighbours(here).filter(cell => isPath(cell) && !visited.has(keyOf(cell)))
      if (!fresh.length) {
        trail.pop()
        continue
      }
      const next = fresh[Math.floor(roll(step) * fresh.length)]
      this.open.add(border(here, next))
      visited.add(keyOf(next))
      trail.push(next)
    }
    this.open.add(border(goal, neighbours(goal).find(inCourt)!))
  }

  connects(a: Cell, b: Cell) { return this.open.has(border(a, b)) }

  /** Reachable neighbours of a cell, the court included. */
  exits(cell: Cell) { return neighbours(cell).filter(next => this.connects(cell, next)) }

  /** Whether a path ends here without leading into the court or out of the maze. */
  deadEnd(cell: Cell) { return isPath(cell) && keyOf(cell) !== keyOf(ENTRANCE) && this.exits(cell).length === 1 }
}
