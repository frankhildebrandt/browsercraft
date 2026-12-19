import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { disc, hoop } from '../../drawing/disc'

/** Middle of the anvil west of the fire, below the beam between two fingertips. */
const ANVIL = -7
const BEAM = 20

/** The crucible stands over the heat pipe, filled to the brim and still pouring towards the anvil. */
export function crucible(p: PrefabBuilder, melt: number) {
  disc(p, 2, 1, B.HullPlate)
  disc(p, 1, 2, B.BoilerShell)
  disc(p, 2, 3, B.HullPlate)
  disc(p, 3, 4, B.HullPlate)
  disc(p, 2, 4, melt)
  hoop(p, 3, 5, B.BeatenCopper)
  disc(p, 2, 5, melt)
  for (const x of [-1, 1]) for (const z of [-3, 3]) {
    p.cell(x, 4, z, B.CopperGrille)
    p.cell(z, 4, x, B.CopperGrille)
  }
  p.box(-4, 1, 0, -4, 5, 0, melt)
  p.cell(-3, 5, 0, melt)
}

/** An anvil far too large for human arms, with its horn towards the entrance. */
export function anvil(p: PrefabBuilder) {
  p.box(ANVIL - 1, 1, -3, ANVIL + 1, 1, 3, B.HullPlate)
  p.box(ANVIL - 1, 2, -1, ANVIL + 1, 2, 1, B.HullPlate)
  p.box(ANVIL - 1, 3, -3, ANVIL + 1, 3, 3, B.HullPlate)
  p.box(ANVIL - 1, 4, -4, ANVIL + 1, 4, 3, B.EngineCasting)
  p.box(ANVIL, 4, 4, ANVIL, 4, 6, B.EngineCasting)
  p.cell(ANVIL, 3, 4, B.EngineCasting)
}

/** What lay on the anvil when the work stopped, still red. */
export const workpieces = {
  Ring: p => {
    p.box(ANVIL, 5, -2, ANVIL, 9, 2, B.Emberstone)
    p.box(ANVIL, 6, -1, ANVIL, 8, 1, B.Air)
    for (const z of [-2, 2]) for (const y of [5, 9]) p.cell(ANVIL, y, z, B.Air)
    p.cell(ANVIL, 5, 0, B.Glow)
  },
  Klinge: p => {
    p.box(ANVIL, 5, -4, ANVIL, 5, 8, B.Emberstone)
    p.box(ANVIL - 1, 5, -4, ANVIL + 1, 5, -4, B.BrassPanel)
    p.box(ANVIL, 5, -6, ANVIL, 5, -5, B.TarredTimber)
    p.cell(ANVIL, 5, 1, B.Glow)
  },
  Glocke: p => {
    p.box(ANVIL - 1, 5, -1, ANVIL + 1, 6, 1, B.Emberstone)
    p.cell(ANVIL, 7, 0, B.Glow)
    p.cell(ANVIL, 8, 0, B.CopperPanel)
  },
} satisfies Record<string, (p: PrefabBuilder) => void>

/** A hammer as long as a boat hangs over the anvil from a beam between two fingertips. */
export function greatHammer(p: PrefabBuilder) {
  const x = ANVIL + 1
  p.box(x, BEAM, -8, x, BEAM, 8, B.BlackfrostIron)
  p.box(x, 14, 0, x, BEAM - 1, 0, B.AnchorChain)
  p.box(x - 1, 11, -3, x + 1, 13, 3, B.BlackfrostIron)
  for (const z of [-3, 3]) p.box(x - 1, 11, z, x + 1, 13, z, B.BeatenCopper)
}

/** A quenching trough with two basins, walled on every side, opposite the anvil. */
export function quench(p: PrefabBuilder) {
  p.box(6, 1, -4, 8, 1, 4, B.BasaltBricks)
  p.box(7, 1, -3, 7, 1, -1, B.Water)
  p.box(7, 1, 1, 7, 1, 3, B.Water)
  p.cell(8, 2, -4, B.CopperLantern)
  p.cell(8, 2, 4, B.CopperLantern)
}
