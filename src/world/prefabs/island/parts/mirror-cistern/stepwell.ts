import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { sandstoneApproach } from '../entrance-steps'

export const cisternFloor = -12

/** Terrace the lantern court around the open throat of the well. */
export function lanternCourt(p: PrefabBuilder) {
  for (let z = -12; z <= 4; z++) {
    const end = 8 - Math.max(0, Math.abs(z + 4) - 4)
    p.box(-end, -6, z, end, -1, z, B.Travertine)
    p.box(-end, 0, z, end, 0, z, B.TravertineTile)
    for (const x of [-end, end]) p.cell(x, 0, z, B.JadeInlay)
  }
  p.box(-4, -6, 3, 4, 0, 13, B.LimestoneAshlar)
  for (const x of [-4, 4]) {
    p.box(x, 1, 3, x, 1, 12, B.MarbleFrieze)
    for (const z of [4, 8, 12]) {
      p.cell(x, 2, z, B.RoseMarble)
      p.cell(x, 3, z, B.CopperLantern)
    }
  }
  sandstoneApproach(p, 14)
}

/** Descend one block per tread; the last four steps pass beneath a ribbed stone lintel. */
export function marbleDescent(p: PrefabBuilder) {
  for (let step = 0; step < -cisternFloor; step++) {
    const z = 12 - step, y = -step
    p.box(-3, cisternFloor, z, 3, y - 1, z, B.Travertine)
    p.box(-2, y, z, 2, y, z, B.MarbleStairs + p.rotation)
    const head = z >= 5 ? 2 : y + 5
    p.box(-2, y + 1, z, 2, head, z, B.Air)
    for (const x of [-3, 3]) {
      p.box(x, y, z, x, head, z, B.TravertineTile)
      p.cell(x, y + 1, z, B.JadeInlay)
      if (step % 4 === 2) p.cell(x, y + 2, z, B.SaltLantern)
    }
    if (z < 5) p.box(-3, head + 1, z, 3, head + 1, z, B.MarbleFrieze)
  }
}
