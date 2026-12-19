import type { Siting } from '../siting'

/** Spacing of the probes; finer than the pillar grid, so that a pillar cannot hide between two of them. */
const STEP = 4
/** Rise above the floor that counts as a pillar instead of rolling ground. */
const PILLAR = 5

/** Ground between the amethyst pillars: the floor lies at the lower third, and every pillar to be felled costs. */
export const clearing = (halfWidth: number, halfLength = halfWidth): Siting => relief => {
  const heights: number[] = []
  for (let x = -halfWidth; x <= halfWidth; x += STEP) for (let z = -halfLength; z <= halfLength; z += STEP) {
    heights.push(relief(x, z))
  }
  heights.sort((a, b) => a - b)
  const y = heights[Math.floor(heights.length / 3)]
  const pillars = heights.filter(height => height > y + PILLAR).length
  return { y, cost: (y - heights[0]) * 2 + pillars * 40 / heights.length }
}
