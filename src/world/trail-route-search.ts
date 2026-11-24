import { GradedTrail, trailKey, type TrailCell, type TrailGround } from './graded-trail'
import type { Vec3 } from './grid'

interface Node {
  readonly point: Vec3
  readonly cost: number
  readonly priority: number
  readonly previous?: Node
  readonly leg?: readonly TrailCell[]
}

class Frontier {
  private readonly nodes: Node[] = []

  push(node: Node) {
    let index = this.nodes.length
    this.nodes.push(node)
    while (index > 0) {
      const parent = (index - 1) >> 1
      if (this.nodes[parent].priority <= node.priority) break
      this.nodes[index] = this.nodes[parent]
      index = parent
    }
    this.nodes[index] = node
  }

  pop() {
    const first = this.nodes[0]
    const last = this.nodes.pop()
    if (!this.nodes.length || !last) return first
    let index = 0
    while (index * 2 + 1 < this.nodes.length) {
      const left = index * 2 + 1, right = left + 1
      const best = right < this.nodes.length && this.nodes[right].priority < this.nodes[left].priority ? right : left
      if (this.nodes[best].priority >= last.priority) break
      this.nodes[index] = this.nodes[best]
      index = best
    }
    this.nodes[index] = last
    return first
  }
}

const distance = (a: Vec3, b: Vec3) => Math.abs(a[0] - b[0]) + Math.abs(a[2] - b[2])
const address = ([x, , z]: Vec3) => trailKey(x, z)

export interface TrailSearchBudget { remaining: number }

function lanes(start: number, end: number, spacing: number, margin: number) {
  const low = Math.min(start, end) - margin, high = Math.max(start, end) + margin
  const coordinates = new Set([start, end])
  for (let value = start - Math.floor((start - low) / spacing) * spacing; value <= high; value += spacing) coordinates.add(value)
  return [...coordinates].sort((a, b) => a - b)
}

function link(a: Vec3, b: Vec3, ground: TrailGround): readonly TrailCell[] | undefined {
  if (distance(a, b) === 1) return a[1] === b[1] ? [a, b].map(at => ({ at, nativeY: ground(at[0], at[2])![1] })) : undefined
  const survey = GradedTrail.survey([[a[0], a[2]], [b[0], b[2]]], (x, z) => {
    const cell = ground(x, z)
    if (!cell) return
    const point = x === a[0] && z === a[2] ? a : x === b[0] && z === b[2] ? b : cell
    return Math.abs(point[1] - cell[1]) <= 8 ? point : undefined
  }, 1, true)
  return survey && [...survey.cells.values()].map(cell => ({ ...cell, nativeY: ground(cell.at[0], cell.at[2])![1] }))
}

/** Look for traversable legs on a sparse grid, then reuse their exact graded voxel paths. */
export function searchTrail(start: Vec3, end: Vec3, ground: TrailGround, spacing: number,
  budget: TrailSearchBudget, options?: {
    engineered?: (a: Vec3, b: Vec3) => readonly TrailCell[] | undefined
    valid?: (cell: TrailCell) => boolean
  }): TrailCell[] | undefined {
  const margin = Math.max(84, Math.min(420, Math.floor(distance(start, end) * .2)))
  const xs = lanes(start[0], end[0], spacing, margin), zs = lanes(start[2], end[2], spacing, margin)
  const xIndex = new Map(xs.map((x, i) => [x, i])), zIndex = new Map(zs.map((z, i) => [z, i]))
  const frontier = new Frontier()
  const best = new Map<number, number>([[address(start), 0]])
  frontier.push({ point: start, cost: 0, priority: distance(start, end) })
  for (let attempt = 0; attempt < 720 && budget.remaining > 0; attempt++, budget.remaining--) {
    const node = frontier.pop()
    if (!node) return
    const [x, y, z] = node.point
    if (best.get(address(node.point)) !== node.cost) continue
    if (x === end[0] && z === end[2]) {
      if (y !== end[1]) return
      const legs: (readonly TrailCell[])[] = []
      for (let cursor: Node | undefined = node; cursor?.leg; cursor = cursor.previous) legs.push(cursor.leg.slice(1))
      return [{ at: start, nativeY: ground(start[0], start[2])![1] }, ...legs.reverse().flat()]
    }
    const xi = xIndex.get(x)!, zi = zIndex.get(z)!
    for (const [nx, nz] of [[xs[xi - 1], z], [xs[xi + 1], z], [x, zs[zi - 1]], [x, zs[zi + 1]]]) {
      if (nx === undefined || nz === undefined) continue
      const next = nx === end[0] && nz === end[2] ? end : ground(nx, nz)
      if (!next) continue
      const baseCost = node.cost + distance(node.point, next) + Math.abs(next[1] - y) * 1.5
      const knownCost = best.get(address(next)) ?? Infinity
      if (baseCost >= knownCost) continue
      const graded = link(node.point, next, ground)
      const natural = graded && (!options?.valid || graded.every(options.valid)) ? graded : undefined
      const leg = natural ?? options?.engineered?.(node.point, next)
      if (!leg) continue
      const cost = natural ? baseCost : baseCost + 12 + leg.filter(cell => cell.work).length * 3
      if (cost >= knownCost) continue
      best.set(address(next), cost)
      frontier.push({ point: next, cost, priority: cost + distance(next, end) * 1.45, previous: node, leg })
    }
  }
}
