import { Block as B } from '../../../../block-ids'
import { redwood, woodVariant } from '../../../../wood-species'
import type { PrefabBuilder } from '../../prefab-builder'

/** Two open timber stringers leave the roots and the post's delivery line visible below each flight. */
function branchFlight(p: PrefabBuilder) {
  for (let step = 1; step <= 6; step++) {
    const z = -step
    p.box(0, step + 1, z, 2, step + 3, z, B.Air)
    p.box(0, step, z, 2, step, z, woodVariant(B.OakStairs, redwood) + (p.rotation + 2) % 4)
    for (const x of [-1, 3]) {
      p.cell(x, step - 1, z, B.RedwoodLog)
      p.cell(x, step, z, B.RedwoodBoards)
      p.cell(x, step + 1, z, B.RedwoodFence)
    }
    p.box(0, step - 1, z, 2, step - 1, z, B.RedwoodBoards)
  }
}

/** Rise across the public porch, turn around the bole and enter the loft from the side gallery. */
export function postStair(p: PrefabBuilder) {
  for (const x of [-3, 0]) {
    for (const z of [7, 13]) p.post(x, -1, z, B.RedwoodLog)
  }
  p.box(-3, 0, 7, 0, 0, 13, B.RedwoodParquet)
  p.box(-3, 1, 7, 0, 4, 13, B.Air)
  p.place(branchFlight, [0, 0, 7], undefined, 1)
  p.box(7, 6, 7, 9, 6, 10, B.RedwoodParquet)
  p.box(7, 7, 7, 9, 9, 9, B.Air)
  p.box(7, 7, 10, 10, 7, 10, B.RedwoodFence)
  p.box(10, 6, 7, 10, 6, 10, B.RedwoodBoards)
  p.box(10, 7, 7, 10, 7, 9, B.RedwoodFence)
  p.post(9, 5, 9, B.RedwoodLog)
  p.cell(9, 8, 10, B.CopperLantern)
  p.place(branchFlight, [7, 6, 7], undefined)
  p.box(6, 12, -2, 9, 12, 0, B.RedwoodParquet)
  p.box(4, 12, -2, 6, 12, 3, B.RedwoodParquet)
  p.box(4, 13, -1, 6, 15, 3, B.Air)
  p.box(5, 13, -2, 9, 13, -2, B.RedwoodFence)
  p.box(9, 13, -1, 9, 13, 0, B.RedwoodFence)
  p.box(6, 13, 1, 6, 13, 3, B.RedwoodFence)
  p.cell(5, 14, -2, B.PaperLantern)
}
