import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { disc } from '../../drawing/disc'

/** Middle of the warm hollow every guardian reaches for. */
export const VENT = 3

/** A crack in the ground with fire in its middle and a worn ring where visitors sat. */
export function vent(p: PrefabBuilder) {
  p.place(hollow, [0, 0, VENT], undefined)
  p.access(0, VENT + 5)
}

function hollow(p: PrefabBuilder) {
  disc(p, 4, 0, B.GlassScree)
  disc(p, 2, 0, B.Obsidian)
  disc(p, 1, 0, B.Emberstone)
  for (const [x, z] of [[-3, 0], [2, 2], [-1, -3], [3, -1]]) p.cell(x, 0, z, B.Emberstone)
  p.cell(0, 0, 0, B.Glow)
  p.cell(0, 1, 0, B.LitCoastLens)
  p.cell(1, 1, 1, B.SulfurVent)
  p.cell(-1, 1, 1, B.LitGlassworksFlue)
}
