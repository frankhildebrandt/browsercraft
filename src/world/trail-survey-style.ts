import { Block } from './block-ids'
import type { Vec3 } from './grid'
import type { MountainPoint } from 'slop3.js/terrain/ridge'
import { hashAt } from './noise'
import { larch, woodVariant } from './wood-species'

export interface TrailStyle {
  readonly width: number
  readonly surface: number
  readonly stairs: number
  readonly rail?: number
  readonly side: -1 | 1
}

export const TRAIL_STYLE_LENGTH = 26

/** Sweep from side to side between the same foot and summit without sharp corners. */
export function trailCurve(seed: number, start: MountainPoint, length: number) {
  const phase = Math.PI * 2 * hashAt(start[0], 5870, start[1], seed)
  const wavelength = Math.min(86, length * .67)
  const amplitude = Math.min(7, length * .07)
  return (step: number) => amplitude * Math.sin(2 * Math.PI * step / wavelength + phase) *
    Math.sin(Math.PI * step / length) ** 2
}

const paving = { surface: Block.GardenPaving, stairs: Block.StoneStairs }
const slate = { surface: Block.SlateAshlar, stairs: Block.SlateAshlarStairs }
const limestone = { surface: Block.LimestoneAshlar, stairs: Block.LimestoneStairs }
const timber = { surface: Block.LarchBoards, stairs: woodVariant(Block.OakStairs, larch) }

/** Keep each material and width coherent along a whole leg of the ascent. */
export function surveyTrailStyle(seed: number, [x, y, z]: Vec3, index: number, total: number, ledge: number,
  fullWidth = 4): TrailStyle {
  const section = Math.floor(index / TRAIL_STYLE_LENGTH)
  const roll = hashAt(x, 5801 + section, z, seed)
  const finish = roll < .23 ? timber : roll < .51 ? slate : roll < .68 ? limestone : paving
  const side = hashAt(x, 5803 + section, z, seed) < .5 ? -1 : 1
  if (index < 6 || index > total - 9) return { ...finish, width: fullWidth, side }
  const pinch = hashAt(x, 5804 + section, z, seed)
  const wide = fullWidth > 4
  const narrow = wide ? ledge >= 6 && pinch < .7 : ledge >= 5 ? pinch < .82 : y > 110 && pinch < .31
  const width = narrow ? 2 : (wide ? ledge >= 4 || pinch > .9 : pinch > .75) ? fullWidth - 1 : fullWidth
  const rail = narrow ? Block.RidgeRope :
    ledge >= 3 || (finish === timber && pinch > .41) ? Block.RidgeHandrail : undefined
  return { ...finish, width, rail, side }
}
