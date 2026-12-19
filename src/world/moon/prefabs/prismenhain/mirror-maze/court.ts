import { Block as B, Item } from '../../../../block-ids'
import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'
import type { Mineral } from '../minerals'
import { REACH, type Maze } from './maze'
import { corner } from './plan'

/** A four-sided crystal of light over a stepped foot; its tip shows above walls and pillars. */
export function heart(p: IslandPrefab, { body, facet, light }: Mineral) {
  p.box(-3, 0, -3, 4, 0, 4, B.MarbleTiles)
  for (const z of [-3, 4]) for (const x of [-3, 4]) p.cell(x, 0, z, light)
  p.box(-1, 0, -1, 2, 1, 2, B.SilverRelief)
  p.box(0, 2, 0, 1, 18, 1, light)
  for (const [i, [x, z, top]] of [[-1, 0, 6], [2, 1, 7], [1, -1, 4], [0, -1, 3], [-1, 1, 3], [2, 0, 4]].entries()) {
    p.box(x, 2, z, x, top + Math.round(p.roll(50 + x * 4 + z) * 2), z, i % 2 ? facet : body)
  }
  p.box(0, 19, 0, 1, 19, 0, light)
  p.cell(0, 20, 0, light)
  p.treasure(0, 1, 4, [{ id: Item.Sapphire, count: 2 }, { id: Item.SilverIngot, count: 5 }, { id: Item.Glass, count: 8 },
    { id: Item.Sunprism, count: 1 }])
}

/** Every dead end holds something, so that nobody turns round for nothing. One visitor had lunch there. */
export function deadEnds(p: IslandPrefab, maze: Maze) {
  const consolations = [B.DiningTable, B.LeyLight, B.CisternMirror, B.QuartzLantern, B.LeyLight, B.CeramicJug, B.SurveyStone]
  let found = 0
  for (let x = -REACH; x <= REACH; x++) for (let z = -REACH; z <= REACH; z++) {
    if (!maze.deadEnd([x, z])) continue
    const [left, back] = corner([x, z])
    p.cell(left, 1, back, consolations[found % consolations.length])
    if (found === 0) {
      p.cell(left, 2, back, B.PlaceSetting)
      p.cell(left + 1, 1, back, B.WickerStool)
    }
    found++
  }
}
