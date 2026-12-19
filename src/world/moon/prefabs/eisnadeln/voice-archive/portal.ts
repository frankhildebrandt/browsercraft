import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { eachColumn } from '../../drawing/sculpt'
import { facet, FLOWER, NEEDLE, PASSAGE } from './plan'

const INSIDE = Math.floor(NEEDLE.room)
const OUTSIDE = NEEDLE.foot + 2

/** A pointed passage through the thick foot, framed by dark jambs. */
export function portal(p: PrefabBuilder, rib: number, voice: number) {
  for (const side of [-1, 1]) {
    p.box(side * 2, 1, INSIDE + 1, side * 2, 4, OUTSIDE, rib)
    p.box(side * 3, 1, NEEDLE.foot - 1, side * 3, 3, OUTSIDE - 1, rib)
    p.cell(side, 5, OUTSIDE, rib)
    p.cell(side * 2, 5, OUTSIDE, voice)
  }
  p.box(-1, 5, INSIDE + 1, 1, 7, OUTSIDE, rib)
  p.box(0, 7, INSIDE + 1, 0, 8, OUTSIDE, rib)
  p.box(-PASSAGE, 1, INSIDE, PASSAGE, 4, OUTSIDE, B.Air)
  p.box(0, 5, INSIDE, 0, 5, OUTSIDE, B.Air)
}

/** Paving inside the needle and out between the petals, with a still basin under the choir. */
export function floors(p: PrefabBuilder) {
  eachColumn(INSIDE, (x, z) => {
    const { radius, toRib } = facet(x, z)
    if (radius <= NEEDLE.room) p.cell(x, 0, z, toRib < .7 ? B.Rimeglass : B.BlackfrostIron)
  })
  p.box(-2, 0, INSIDE, 2, 0, FLOWER, B.SlateMosaic)
  p.box(0, 0, INSIDE, 0, 0, FLOWER, B.Rimeglass)
  eachColumn(2, (x, z) => {
    if (Math.abs(x) + Math.abs(z) > 3) return
    const water = Math.abs(x) + Math.abs(z) < 2
    p.cell(x, -1, z, B.RimeveinPillar)
    p.cell(x, 0, z, water ? B.Water : B.RimeveinPillar)
  })
  p.access(0, FLOWER + 1)
}
