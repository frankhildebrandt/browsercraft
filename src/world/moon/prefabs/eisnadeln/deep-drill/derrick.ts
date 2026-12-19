import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { line } from '../../drawing/line'

/** Half-widths of the bays from the ground to the crown; every bay stands a step inside the one below. */
const bays = [7, 6, 5, 4, 3] as const
const BAY = 7
/** Height of the crown platform above the ground. */
export const CROWN = bays.length * BAY

/** A tapering lattice mast on four legs, with a brace zigzagging up each side and a lamp on top. */
export function derrick(p: PrefabBuilder, steel: number) {
  for (const [i, half] of bays.entries()) {
    const foot = i * BAY
    for (const sx of [-half, half]) for (const sz of [-half, half]) p.box(sx, foot, sz, sx, foot + BAY, sz, steel)
    for (const side of [-half, half]) {
      p.box(-half, foot + BAY, side, half, foot + BAY, side, steel)
      p.box(side, foot + BAY, -half, side, foot + BAY, half, steel)
    }
    if (i > 0) braces(p, foot, half, i % 2 ? 1 : -1, steel)
    for (const sx of [-half, half]) p.cell(sx, foot + BAY + 1, sx * (i % 2 ? 1 : -1), B.QuartzLantern)
  }
  crownBlock(p, steel)
}

/** One diagonal on each side of a bay, from the foot of one leg to the head of the other. */
function braces(p: PrefabBuilder, foot: number, half: number, way: 1 | -1, steel: number) {
  for (const [along, y] of line([way * (1 - half), foot + 1, 0], [way * (half - 1), foot + BAY - 1, 0])) {
    for (const side of [-half, half]) {
      p.cell(along, y, side, steel)
      p.cell(side, y, along, steel)
    }
  }
}

/** The sheave on its beams, a small rail round it and a red lamp against the stars. */
function crownBlock(p: PrefabBuilder, steel: number) {
  p.box(-3, CROWN, -3, 3, CROWN, 3, B.SteelGrating)
  p.box(-1, CROWN, -3, 1, CROWN, 3, B.HullPlate)
  for (const side of [-3, 3]) {
    p.box(-2, CROWN + 1, side, 2, CROWN + 1, side, B.IronFence)
    p.box(side, CROWN + 1, -2, side, CROWN + 1, 2, B.IronFence)
  }
  for (const side of [-1, 1]) p.box(side, CROWN + 1, -1, side, CROWN + 4, 1, steel)
  p.box(0, CROWN + 1, -1, 0, CROWN + 3, 1, B.CopperPanel)
  p.box(0, CROWN + 4, 0, 0, CROWN + 8, 0, B.IronFence)
  p.cell(0, CROWN + 9, 0, B.SeaBeacon)
}

/** Canvas laced round the working level against drifting rime, with a torn upper edge. */
export function windscreen(p: PrefabBuilder, cloth: number) {
  const half = bays[0]
  for (let side = 1 - half; side < half; side++) {
    const height = BAY - 1 - Math.abs(side * 5) % 3
    p.box(side, 1, -half, side, height, -half, cloth)
    p.box(-half, 1, side, -half, height, side, cloth)
  }
}
