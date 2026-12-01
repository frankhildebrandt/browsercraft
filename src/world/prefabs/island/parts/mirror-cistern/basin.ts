import { mirrorInlays } from '../../../../../blocks/families/cistern-mirror'
import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** A removable sluice admits the upper tank's finite water charge into a trefoil gauge below the aisle. */
export function gaugingBasin(p: PrefabBuilder) {
  p.box(-3, 0, -13, 3, 2, -8, B.GreenCeramic)
  p.box(-2, 2, -12, 2, 2, -9, B.Air)
  p.box(-2, 0, -12, 2, 1, -9, B.Water)
  p.cell(0, 0, -8, B.WindAshlar)
  p.cell(0, 1, -8, B.CopperPanel)
  p.cell(0, 2, -8, B.SalternValve)
  for (const x of [-2, 2]) {
    p.cell(x, 2, -8, B.MarbleFrieze)
    p.cell(x, 3, -8, x < 0 ? B.DriftPearl : B.CisternMirror + p.rotation)
    p.cell(x / 2, 2, -8, B.Air)
  }
  for (const [row, half] of [0, 0, 1, 2, 1, 0].entries()) {
    const z = -7 + row
    p.box(-half, -1, z, half, -1, z, B.BasinMosaic)
    p.box(-half, 0, z, half, 0, z, B.Air)
    for (const x of [-half - 1, half + 1]) p.cell(x, 0, z, B.RoseMarble)
  }
  for (const [x, y, z] of mirrorInlays) p.cell(2 + x, 3 + y, -8 + z, B.SilverRelief)
}
