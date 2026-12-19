import { Block as B } from '../../../../block-ids'
import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'
import { Side, turned } from '../../drawing/bearings'
import { BATH, HOUSE } from './plan'
import type { Lining } from './shell'

/** Steps over the low rim of the bowl, with towels and two hot stones under the water. */
export function bathSteps(p: IslandPrefab) {
  const { x, z, water } = BATH, foot = x - 11
  for (let step = 1; step <= water; step++) {
    if (step > 1) p.box(foot + step, 0, z - 1, foot + step, step - 1, z + 1, B.Granite)
    p.box(foot + step, step, z - 1, foot + step, step, z + 1, turned(p, B.StoneStairs, Side.right))
  }
  p.box(foot + 4, water, z - 1, x - 4, water, z + 1, B.Granite)
  p.box(foot + 4, water + 1, z - 1, x - 2, water + 4, z + 1, B.Air)
  p.cell(foot + 5, water + 1, z + 1, B.FoldedBathLinen)
  for (const dz of [-2, 2]) p.cell(x + 1, 1, z + dz, B.SteamingBathStone)
}

/** Splinters of the break between the halves and the geologist's tools in front of the door. */
export function yard(p: IslandPrefab, { body, facet }: Lining) {
  for (const [i, [x, z]] of [[5, 2], [3, 12], [-15, 4], [0, 13], [-12, 8]].entries()) {
    const block = i % 2 ? facet : body
    p.box(x, 1, z, x, 1 + Math.round(p.roll(90 + i) * 2), z, block)
    p.cell(x + 1, 1, z, i % 2 ? B.Chalk : block)
  }
  p.cell(HOUSE.x + 4, 1, 3, B.Bench)
  p.cell(HOUSE.x + 5, 1, 3, B.FreightCrate)
  p.cell(HOUSE.x - 4, 1, 4, B.SurveyStone)
  for (const [x, z] of [[-2, 6], [0, 7]]) p.box(x, 0, z, x, 0, z + 1, B.Slabs)
  p.cell(1, 1, 4, B.CopperLantern)
}
