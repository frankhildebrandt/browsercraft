import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { stoneApproach } from '../entrance-steps'
import { STAIR, TERRACES, type BrickStyle } from './terraces'

export const COURT = { half: 9, from: TERRACES[0] + 1, front: STAIR.foot + 5 } as const

/** A paved court with two winged guardians beside the foot of the stairs. */
export function court(p: PrefabBuilder, style: BrickStyle) {
  const { half, from, front } = COURT
  for (let x = -half; x <= half; x++) for (let z = from; z <= front; z++) {
    if (Math.abs(x) <= STAIR.half + 1 && z <= STAIR.foot) continue
    if (z <= from + 1 && Math.abs(x) > STAIR.half + 1) p.post(x, 0, z, style.body)
    else p.post(x, 0, z, Math.abs(x) <= 1 ? style.glaze : B.SandstoneAshlar)
  }
  for (const side of [-1, 1]) {
    guardian(p, side * 5, STAIR.foot + 1)
    p.cell(side * 8, 1, front - 1, style.trim)
    p.cell(side * 8, 2, front - 1, B.Campfire)
  }
  stoneApproach(p, front + 1, { tread: B.SandstoneAshlarStairs, footing: style.body })
}

/** A crouching lion with raised wings, looking down the processional way. */
function guardian(p: PrefabBuilder, x: number, z: number) {
  p.box(x, 1, z - 3, x, 1, z + 1, B.SandstoneAshlar)
  p.box(x, 2, z - 3, x, 3, z, B.LimestoneAshlar)
  p.box(x, 4, z, x, 5, z, B.LimestoneAshlar)
  p.cell(x, 4, z + 1, B.TotemEye)
  p.cell(x, 6, z, B.GoldFiligree)
  p.box(x, 4, z - 2, x, 5, z - 2, B.SandstoneCarving)
  p.cell(x, 5, z - 3, B.SandstoneCarving)
}
