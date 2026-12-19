import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { layerAt, SHAFT } from './plan'

const CORE = 9

/** Drilled cores in a steel rack. Each tier continues the layers where the one above it ended. */
export function coreRack(p: PrefabBuilder) {
  for (let tier = 0; tier < 3; tier++) for (let row = 0; row < 2; row++) for (let i = 0; i < CORE; i++) {
    p.cell(row * 2, 1 + (2 - tier) * 2, i, layerAt((tier * 2 + row) * CORE * .55 + i * .55))
  }
  for (const z of [1, CORE - 2]) {
    for (const y of [2, 4]) p.box(0, y, z, 2, y, z, B.SteelGrating)
    for (const x of [-1, 1, 3]) p.box(x, 1, z, x, 6, z, B.IronFence)
  }
}

/** The steam winch: a drum between two cheeks with its boiler and a leaning stack of firewood. */
export function winch(p: PrefabBuilder, steel: number) {
  p.box(-2, 0, -2, 2, 0, 3, B.SteelGrating)
  for (const x of [-2, 2]) p.box(x, 1, -1, x, 3, 1, steel)
  p.box(-1, 1, 0, 1, 3, 0, B.RopeCoil)
  p.box(-1, 2, -1, 1, 2, 1, B.HullPlate)
  p.box(-1, 1, 3, 0, 2, 4, B.BoilerShell)
  p.cell(1, 1, 3, B.LitBoilerFurnace)
  p.box(0, 3, 4, 0, 6, 4, B.BoilerShell)
  p.cell(0, 7, 4, B.FunnelCrown)
}

/** A guard rail round the mouth of the shaft, open at the head of the stair, with a post for its first lamp and more lamps on the way there. */
export function mouth(p: PrefabBuilder) {
  const { wall, stair } = SHAFT
  for (let side = -wall; side <= wall; side++) {
    for (const edge of [-wall, wall]) {
      if (side !== -stair || edge < 0) p.cell(side, 1, edge, B.IronFence)
      p.cell(edge, 1, side, B.IronFence)
    }
  }
  p.cell(-stair, 1, wall, B.Air)
  p.cell(-wall, 2, stair, B.IronFence)
  for (const x of [-5, -1]) {
    p.box(x, 1, 9, x, 3, 9, B.IronFence)
    p.cell(x, 4, 9, B.QuartzLantern)
  }
  p.box(-4, 0, 5, -2, 0, 12, B.SteelGrating)
}
