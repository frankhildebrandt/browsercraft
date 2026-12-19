import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { eachColumn } from '../../drawing/sculpt'
import { stairwell } from './helix'
import { facet, NEEDLE, onLookout, opensOut } from './plan'

const { gallery, room, neck } = NEEDLE

const REACH = 11

const onRim = (x: number, z: number) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => !onLookout(x + dx, z + dz))

/** The lookout near the tip: a floor inside and four balconies between the ribs, each reached through an arch. */
export function lookout(p: PrefabBuilder, voice: number) {
  eachColumn(REACH, (x, z) => {
    if (!onLookout(x, z)) return
    const { radius, panel, across } = facet(x, z), outside = radius > neck + .5, edge = outside && onRim(x, z)
    if (!edge && radius > room) p.cell(x, gallery - 1, z, B.SlateAshlar)
    if (!stairwell(x, z)) p.cell(x, gallery, z, radius > neck ? B.SlateMosaic : B.BlackfrostIron)
    if (edge) p.cell(x, gallery + 1, z, B.SlateBridgeParapet)
    if (opensOut(panel) && !outside && radius > room && Math.abs(across) < 1.6) {
      p.box(x, gallery + 1, z, x, gallery + (Math.abs(across) < .6 ? 5 : 4), z, B.Air)
    }
  })
  for (const [x, z] of [[0, 8], [8, 0], [0, -8], [-8, 0]]) p.cell(x, gallery, z, voice)
}

/** The choir: glowing splinters on one long chain from the spire down into the well. */
export function choir(p: PrefabBuilder, voice: number) {
  const beam = gallery + 12, lowest = 7
  p.box(-4, beam, 0, 4, beam, 0, B.BlackfrostIron)
  p.box(0, beam, -4, 0, beam, 4, B.BlackfrostIron)
  p.box(0, lowest, 0, 0, beam - 1, 0, B.IronBridgeHanger)
  for (let y = lowest, gap = 4; y < beam - 2; y += gap, gap = gap % 7 + 3) {
    p.box(0, y, 0, 0, y + 1, 0, voice)
    p.cell(0, y + 2, 0, B.Rimeglass)
  }
}
