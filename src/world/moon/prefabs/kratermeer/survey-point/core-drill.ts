import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'

const KNEE = 4
const HEAD = 10

/** A slender drill tower over its bore, with the cores laid out in a row. */
export function coreDrill(p: PrefabBuilder) {
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    p.box(x * 2, 1, z * 2, x * 2, 1, z * 2, B.FunnelPlate)
    p.box(x * 2, 2, z * 2, x * 2, KNEE - 1, z * 2, B.IronFence)
    p.box(x, KNEE + 1, z, x, HEAD - 1, z, B.SteelGrating)
  }
  frame(p, KNEE, 2)
  frame(p, HEAD, 1)
  p.box(0, KNEE, 0, 0, HEAD, 0, B.AnchorChain)
  p.box(0, HEAD + 1, 0, 0, HEAD + 1, 0, B.EngineCasting)
  p.cell(0, HEAD + 2, 0, B.SeaBeacon)
  p.box(0, -2, 0, 0, 2, 0, B.QuartzPillar)
  p.cell(0, 3, 0, B.BeatenCopper)
  cores(p)
}

/** A square ring that ties the four legs together. */
function frame(p: PrefabBuilder, y: number, half: number) {
  for (const side of [-half, half]) {
    p.box(-half, y, side, half, y, side, B.FunnelPlate)
    p.box(side, y, -half, side, y, half, B.FunnelPlate)
  }
}

/** Samples in the order they came up, each a little darker than the one before. */
function cores(p: PrefabBuilder) {
  for (const [i, rock] of [B.Pumice, B.PaleScree, B.Tuff, B.Granite, B.Basalt].entries()) p.box(-6, 1, i - 1, -4, 1, i - 1, rock)
}
