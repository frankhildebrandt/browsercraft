import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** Local direction a flight climbs towards: 0 +Z, 1 -X, 2 -Z, 3 +X. */
type Bearing = 0 | 1 | 2 | 3

export interface SpiralStep {
  /** Columns of this step, two wide across the lane, four in a corner landing. */
  readonly cells: readonly (readonly [number, number])[]
  /** Height of the block a climber stands on. */
  readonly y: number
  /** Climbing direction of a stair step; landings and the entrance floor are flat. */
  readonly climb?: Bearing
}

const sides: readonly { along: readonly (readonly [number, number])[]; climb: Bearing; corner: readonly [number, number] }[] = [
  // Each side runs three steps across the lane between the newel and the wall, then turns on a square landing.
  { along: [[1, 0], [0, 0], [-1, 0]].map(([x]) => [x, 2.5] as const), climb: 1, corner: [-2.5, 2.5] },
  { along: [1, 0, -1].map(z => [-2.5, z] as const), climb: 2, corner: [-2.5, -2.5] },
  { along: [-1, 0, 1].map(x => [x, -2.5] as const), climb: 3, corner: [2.5, -2.5] },
  { along: [-1, 0, 1].map(z => [2.5, z] as const), climb: 0, corner: [2.5, 2.5] },
]

/** Spread a lane center at ±2.5 over the two cells of the lane. */
const lane = (c: number) => Number.isInteger(c) ? [c] : [c - .5, c + .5]
const columns = ([x, z]: readonly [number, number]) => lane(x).flatMap(cx => lane(z).map(cz => [cx, cz] as const))

/**
 * Two turns of a square spiral round a 3 × 3 newel inside a 7 × 7 shaft. The entrance side starts on the floor;
 * every following side climbs three steps and ends on a flat corner landing at the height of its last step.
 * The returned list ends with the step that climbs onto a platform `top`.
 */
export function spiralSteps(top: number): SpiralStep[] {
  const steps: SpiralStep[] = []
  let y = 0
  for (let turn = 0; y < top; turn++) {
    for (const [index, side] of sides.entries()) {
      for (const [i, at] of side.along.entries()) {
        const floor = turn === 0 && index === 0 && i < 2
        if (!floor) y++
        steps.push({ cells: columns(at), y, climb: floor ? undefined : side.climb })
        if (y === top) return steps
      }
      steps.push({ cells: columns(side.corner), y })
    }
  }
  return steps
}

/** Build the spiral with supported steps, an open well under it and lamp niches in the newel. */
export function windingStair(p: PrefabBuilder, { top, landing, newel }: { top: number; landing: number; newel: number }) {
  const steps = spiralSteps(top)
  for (const { cells, y, climb } of steps) {
    for (const [x, z] of cells) {
      if (y === 0) continue
      p.cell(x, y, z, climb === undefined ? landing : B.OakStairs + (p.rotation + climb) % 4)
    }
  }
  p.box(-1, 0, -1, 1, top - 1, 1, newel)
  for (let y = 3; y < top; y += 4) {
    for (const [x, z] of [[0, 1], [-1, 0], [0, -1], [1, 0]]) p.cell(x, y, z, B.CopperLantern)
  }
  return steps
}
