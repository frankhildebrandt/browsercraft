import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** Shape the crest from separate pillars with unequal tips and loose rock at the foot. */
export function basaltFin(p: PrefabBuilder, { ribs, face, broken }: {
  ribs: readonly number[]; face: number; broken: boolean
}) {
  const middle = Math.floor(ribs.length / 2)
  for (const [index, height] of ribs.entries()) {
    const z = index - middle
    const top = Math.max(5, height - Number(broken && index % 2 === 0) * 2)
    for (const x of [-1, 0, 1]) p.post(x, 0, z, Block.ScarRock)
    p.box(-1, 1, z, 1, top - 3, z, Block.ScarRock)
    p.box(0, 2, z, 0, top, z, Block.BasaltColumn)
    p.box(-face, 3, z, -face, top - 2, z, Block.BasaltColumn)
    if (broken && index % 2 === 0) p.cell(face, 1, z, Block.BasaltHalf)
    if (index === middle) p.cell(face, top - 3, z, Block.SulfurGlass)
  }
}
