import type { Terrain } from '../terrain'
import type { RailPoint } from './network'

/** Place the two turns on headlands where possible, leaving the water crossing as one straight span. */
export function coastalBend(terrain: Terrain, from: RailPoint, to: RailPoint, axis: 0 | 1, offset: number) {
  const across = 1 - axis, middle = Math.round((from[axis] + to[axis]) / 2)
  const margin = 24 + Math.abs(offset)
  const low = Math.min(from[axis], to[axis]) + margin, high = Math.max(from[axis], to[axis]) - margin
  const stagger = Math.sign((from[across] - to[across]) * offset) * Math.abs(offset)
  const bends = [[0, 0], [stagger, offset]]
  const penalty = (along: number) => {
    let cost = Math.abs(middle - along) * .03
    for (const [shift, side] of bends) for (const station of [from, to]) {
      const lateral = station[across] + side
      const [x, z] = axis === 0 ? [along + shift, lateral] : [lateral, along + shift]
      const depth = terrain.waterlineAt(x, z) - terrain.surface(x, z)
      if (depth >= 0) cost += 160 + Math.min(depth, 100)
    }
    return cost
  }
  let best = middle, score = penalty(middle)
  for (let i = 0; score > 0 && low < high && i <= 20; i++) {
    const along = Math.round(low + (high - low) * i / 20), cost = penalty(along)
    if (cost < score) { best = along; score = cost }
  }
  return best
}
