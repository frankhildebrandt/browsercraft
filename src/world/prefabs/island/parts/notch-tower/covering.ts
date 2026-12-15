import type { PrefabBuilder } from '../../prefab-builder'

/** The blocks of one roof covering. */
export interface Covering {
  readonly shell: number
  readonly pitch: number
  readonly ridge: number
  /** Corner piece for the hips. It slopes diagonally, so its edges meet the wedges of both sides without a step. */
  readonly hip: number
}

/** Side towards which a roof wedge rises: 0 +Z, 1 -X, 2 -Z, 3 +X. */
export type Uphill = 0 | 1 | 2 | 3

/** One column of roof `rise` courses above the eaves at `y`: a wedge on a closed shell, so no diagonal gap opens. */
export function tile(p: PrefabBuilder, { shell, pitch }: Covering, x: number, y: number, z: number, rise: number, uphill: Uphill) {
  if (rise > 0) p.cell(x, y + rise - 1, z, shell)
  p.cell(x, y + rise, z, pitch + (p.rotation + uphill) % 4)
}

/** A 45-degree saddle with its ridge along local X, from the eaves at `y` on z = ±`half` up to the rounded ridge. */
export function saddleRoof(p: PrefabBuilder, covering: Covering,
  { x0, x1, half, y }: { x0: number; x1: number; half: number; y: number }) {
  for (let x = x0; x <= x1; x++) for (let z = -half; z <= half; z++) {
    tile(p, covering, x, y, z, half - Math.abs(z), z > 0 ? 2 : 0)
  }
  p.box(x0, y + half, 0, x1, y + half, 0, covering.ridge + p.rotation % 4)
}
