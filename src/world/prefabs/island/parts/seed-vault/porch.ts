import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { landwardSteps } from '../signal-station/quarters'

/** Bank the cellar in pale pumice and let the rim thin into the natural ash. */
export function pumiceBank(p: PrefabBuilder) {
  for (let z = -14; z <= 9; z++) for (let x = -13; x <= 13; x++) {
    const d = Math.hypot(x / 13.5, (z + 3) / 12)
    if (d > 1) continue
    const top = Math.round(3.9 - d * d * 6 + .5 * Math.cos(x * .65 + z * .7))
    p.post(x, top, z, B.Tuff)
    p.cell(x, top, z, B.Pumice)
  }
}

/** A recessed red and copper arch frames the stair; flowering troughs flank the landing. */
export function vaultEntrance(p: PrefabBuilder) {
  for (let z = 2; z <= 13; z++) {
    const step = Math.max(0, 12 - z), y = -step
    p.box(-2, -11, z, 2, y, z, B.BasaltBricks)
    p.box(-2, y, z, 2, y, z, z <= 12 ? B.BasaltStairs + p.rotation : B.Terrazzo)
    p.box(-2, y + 1, z, 2, z < 9 ? y + 5 : 4, z, B.Air)
    for (const x of [-3, 3]) {
      p.box(x, y, z, x, z < 9 ? y + 5 : 1, z, B.TuffBricks)
      if (z < 9) p.cell(x, y + 2, z, z % 3 === 0 ? B.CopperLantern : B.CopperPanel)
    }
    if (z < 9) p.box(-3, y + 6, z, 3, y + 6, z, B.TuffBricks)
  }
  for (let x = -6; x <= 6; x++) {
    const arch = 5 - Math.max(0, Math.abs(x) - 1)
    for (let z = 8; z <= 10; z++) {
      const rim = arch - (z === 10 ? 1 : 0)
      if (z === 8 && Math.abs(x) <= 2) p.box(x, 2, z, x, rim, z, B.Pumice)
      if (Math.abs(x) >= 3) p.box(x, -2, z, x, rim, z, B.TuffBricks)
      p.box(x, rim, z, x, arch, z, z === 10 ? B.BeatenCopper : B.Pumice)
      if (z === 9) p.cell(x, rim + 1, z, B.OxidizedCopper)
    }
  }
  p.cell(0, 4, 10, B.PoppyHem)
  for (const side of [-1, 1]) {
    const x = side * 4
    p.box(x - 1, -6, 11, x + 1, 0, 13, B.BasaltBricks)
    p.box(x - 1, 1, 11, x + 1, 1, 12, B.DarkSoil)
    p.cell(x, 2, 11, B.AshPoppy)
    p.cell(x + side, 2, 12, B.AshPoppy)
    p.cell(x, 1, 13, B.CopperLantern)
  }
  p.workspot('water', 2, 13, [3, 12], 1)
  p.place(landwardSteps, [0, 0, 13], { run: 1, stair: B.BasaltStairs, footing: B.BasaltBricks })
}
