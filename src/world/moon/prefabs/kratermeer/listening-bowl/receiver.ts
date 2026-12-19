import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { FOCUS, ivory } from './plan'
import { CROWN, ribBearings, type BrokenRib } from './ribs'

/** Half widths of the hanging stone from its lowest to its highest row. */
const receivers = {
  Tropfen: [1, 2, 3, 3, 2, 2, 1],
  Linse: [1, 3, 4, 3, 1],
  Spindel: [0, 1, 1, 2, 2, 2, 1, 1, 0],
} as const
/** Distance of the chains from the axis. */
const YOKE = 3

/** The receiver hangs on one chain from every standing rib, its light caught between two carved shells. */
export function receiver(p: PrefabBuilder, shape: keyof typeof receivers, broken: BrokenRib) {
  const rows = receivers[shape], belt = rows.length >> 1, bottom = FOCUS - belt
  for (const [name, bearing] of Object.entries(ribBearings)) {
    if (name !== broken) hanger(p, bearing)
  }
  p.cell(0, bottom - 1, 0, B.FrostBeacon)
  for (const [row, half] of rows.entries()) {
    for (let x = -half; x <= half; x++) for (let z = -half; z <= half; z++) {
      const corner = Math.abs(x) + Math.abs(z)
      if (corner > half * 1.5) continue
      p.cell(x, bottom + row, z, row === belt && corner > half - 1 ? B.FrostBeacon : row === belt ? ivory : B.WaveCarving)
    }
  }
}

/** A chain from the underside of a rib down to an arm that grips the belt of the stone. */
function hanger(p: PrefabBuilder, bearing: number) {
  for (let reach = 1; reach <= YOKE; reach++) {
    const x = Math.round(reach * Math.sin(bearing)), z = Math.round(reach * Math.cos(bearing))
    p.cell(x, FOCUS, z, ivory)
    if (reach === YOKE) p.box(x, FOCUS + 1, z, x, CROWN - 1, z, B.AnchorChain)
  }
}
