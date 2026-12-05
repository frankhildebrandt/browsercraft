import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { stoneApproach } from '../entrance-steps'
import { STAIR, TERRACES, type TempleStone } from './pyramid'

/** The paved court before the pyramid, from its foot to the steps down to the public approach. */
export const PLAZA = { half: 9, from: TERRACES[0] + 1, front: STAIR.foot + 6 } as const

/**
 * A plastered court with a fire altar, a rain basin and a stela either side of the axis. Stelae like these were
 * raised as record stones at the close of each counted cycle.
 */
export function templePlaza(p: PrefabBuilder, stone: TempleStone, paving: number) {
  const { half, from, front } = PLAZA
  for (let x = -half; x <= half; x++) for (let z = from; z <= front; z++) {
    if (Math.abs(x) <= STAIR.half + 1 && z <= STAIR.foot) continue
    p.post(x, 0, z, Math.abs(x) <= 1 ? stone.band : paving)
  }
  for (const s of [-1, 1]) {
    stela(p, stone, s * 7, STAIR.foot + 3)
    p.cell(s * 6, 1, STAIR.foot - 3, stone.band)
    p.cell(s * 6, 2, STAIR.foot - 3, B.Campfire)
    basin(p, stone, s, STAIR.foot + 1)
  }
  stoneApproach(p, front + 1, { tread: stone.stair, footing: stone.body })
}

/** A tall carved slab with jade glyph panels, its crown carrying a staring head. */
function stela(p: PrefabBuilder, stone: TempleStone, x: number, z: number) {
  p.cell(x, 1, z, stone.band)
  p.box(x, 2, z, x, 4, z, stone.body)
  p.cell(x, 3, z, stone.accent)
  p.cell(x, 5, z, B.TotemEye)
  p.cell(x, 1, z + 1, stone.band)
}

/** A shallow basin set into the paving beside the axis, fed by rain off the stair. */
function basin(p: PrefabBuilder, stone: TempleStone, side: number, z: number) {
  const [a, b] = [side * 2, side * 5]
  p.box(Math.min(a, b), 0, z, Math.max(a, b), 0, z + 2, stone.band)
  p.box(Math.min(a, b) + 1, 0, z + 1, Math.max(a, b) - 1, 0, z + 1, B.Water)
}
