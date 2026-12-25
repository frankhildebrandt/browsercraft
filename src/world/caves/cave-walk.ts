import type { Vec3 } from '../grid'
import { hashAt } from '../noise'

export const STRIDE = 2.2

/** Repeatable random numbers in [0, 1) for one natural feature. */
export type Draw = () => number

export function caveDraw(seed: number, tag: number): Draw {
  let draw = 0
  return () => hashAt(draw++, tag, 8300, seed)
}

export interface Walk {
  readonly from: Vec3
  readonly heading: number
  /** Slope the passage keeps returning to. */
  readonly pitch: number
  readonly length: number
  /** How sharply the passage may turn with every stride. */
  readonly turn: number
  readonly minY: number
  ceiling(x: number, z: number): number
  /** The passage bends back once it is farther than `reach` from here. */
  readonly home: readonly [x: number, z: number]
  readonly reach: number
}

export interface WalkStep { readonly at: Vec3; readonly heading: number; readonly progress: number }

const angleBetween = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a))

/** Wander through rock with a momentum of its own. Slopes stay gentle enough to climb back out. */
export function caveWalk({ from, heading, pitch, length, turn, minY, ceiling, home, reach }: Walk, draw: Draw): WalkStep[] {
  const steps: WalkStep[] = []
  const count = Math.ceil(length / STRIDE)
  let [x, y, z] = from, bend = 0, slope = 0
  for (let i = 0; i <= count; i++) {
    steps.push({ at: [x, y, z], heading, progress: i / count })
    bend = bend * .72 + (draw() - .5) * turn
    slope = pitch + (slope - pitch) * .88 + (draw() - .5) * .22
    const back = Math.max(Math.abs(x - home[0]), Math.abs(z - home[1])) > reach
    heading += back ? angleBetween(heading, Math.atan2(home[1] - z, home[0] - x)) * .42 : bend
    x += Math.cos(heading) * STRIDE
    z += Math.sin(heading) * STRIDE
    const top = Math.max(minY, ceiling(x, z))
    if (y <= minY) slope = Math.abs(slope)
    if (y >= top) slope = -Math.abs(slope)
    slope = Math.min(.5, Math.max(-.5, slope))
    y = Math.max(y - STRIDE * .7, Math.min(top, Math.max(minY, y + slope * STRIDE)))
  }
  return steps
}
