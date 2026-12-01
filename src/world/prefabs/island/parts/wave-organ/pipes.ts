import { bellTiles } from '../../../../../blocks/families/organ-bell'
import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** Riveted ranks curve out of the roof, ending in flared bells with a recessed, open bore. */
export function windPipe(p: PrefabBuilder, { rise, lean, side }: { rise: number; lean: number; side: number }) {
  for (let y = 0; y <= rise; y++) {
    const bend = y / rise
    const x = side * Math.round(lean * bend ** 2)
    const z = Math.round(3 * bend ** 3)
    const hoop = y === 1 || y === rise - 4
    const metal = hoop ? B.BrassPanel : B.CopperPanel
    p.box(x - 1, y, z, x + 1, y, z, metal)
    p.box(x, y, z - 1, x, y, z + 1, hoop ? B.BrassPanel : B.OxidizedCopper)
    if (y === rise) p.box(x - 1, y, z, x + 1, y, z + 1, B.StormCopper)
  }
  const x = side * lean
  p.box(x - 1, rise, 4, x + 1, rise, 5, B.CopperPanel)
  p.box(x, rise - 1, 4, x, rise + 1, 5, B.OxidizedCopper)
  p.cell(x, rise, 4, B.PolishedObsidian)
  p.cell(x, rise, 5, B.Air)
  for (const [index, [dx, dy]] of bellTiles.entries()) {
    p.cell(x + dx, rise + dy, 6, B.OrganBell + p.rotation * bellTiles.length + index)
  }
}
