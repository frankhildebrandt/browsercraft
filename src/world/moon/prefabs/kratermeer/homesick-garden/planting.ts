import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { DOME_HALF, inPlan } from './dome'

/** Real soil from home under the glass, with a paved way from the airlock to the bench. */
export function lawn(p: PrefabBuilder) {
  for (let x = -DOME_HALF; x <= DOME_HALF; x++) for (let z = -DOME_HALF; z <= DOME_HALF; z++) {
    if (inPlan(DOME_HALF, x, z)) p.cell(x, 0, z, B.Meadow)
  }
  p.box(0, 0, 2, 0, 0, DOME_HALF, B.GardenPaving)
  p.box(1, 0, 2, 4, 0, 2, B.GardenPaving)
}

/** Vegetable rows on the left, a seat and a laid table on the right, light in the grass. */
export function homestead(p: PrefabBuilder, crop: number) {
  for (let z = -1; z <= 3; z += 2) for (let x = -6; x <= -4; x++) {
    p.cell(x, 0, z, B.TilledEarth)
    p.cell(x, 1, z, crop)
  }
  p.box(2, 1, 1, 3, 1, 1, B.WoodenSeat)
  p.cell(5, 1, 2, B.DiningTable)
  p.cell(5, 2, 2, B.PlaceSetting)
  for (const x of [-3, 3]) p.cell(x, 1, 6, B.QuartzLantern)
}

/** A shallow pond behind the tree, lit from below. */
export function pond(p: PrefabBuilder) {
  p.box(1, -1, -6, 4, -1, -4, B.Silt)
  p.box(1, 0, -6, 4, 0, -4, B.Water)
  p.cell(4, 0, -4, B.Meadow)
  p.cell(2, -1, -5, B.FrostBeacon)
  for (const [x, z] of [[0, -5], [5, -5]]) p.cell(x, 1, z, B.Reeds)
  p.cell(4, 1, -4, B.Moonbell)
  p.cell(-2, 1, -6, B.Moonbell)
}
