import { Block } from '../../../block-ids'
import type { PrefabBuilder } from '../prefab-builder'
import { houseRoof } from './toolkit'

/** One dry sleeping berth behind a screened wall, with a central aisle facing the jetty. */
export function fishingLodge(p: PrefabBuilder, { covering, wall }: {
  covering: 'thatch' | 'cedar' | 'tile'; wall: number
}) {
  const { beam } = p.palette
  for (const side of [-2, 2]) {
    p.box(side, 1, -2, side, 3, 2, wall)
    p.box(side, 2, -1, side, 2, 1, Block.OakWindow + (p.rotation + 1) % 2)
    p.box(-1, 1, side, 1, 3, side, wall)
    for (const z of [-2, 2]) p.box(side, 1, z, side, 3, z, beam)
  }
  p.cell(0, 2, -2, Block.OakWindow + p.rotation % 2)
  p.box(0, 1, 2, 0, 2, 2, Block.Air)
  p.bed(-1, 1, -1, 0)
  p.cell(1, 1, -1, Block.DiningTable)
  p.cell(1, 2, -1, Block.CeramicJug)
  p.cell(1, 1, 1, Block.WickerStool)
  p.cell(-1, 3, 1, Block.HangingLantern)
  p.place(houseRoof, [0, 4, 0], { halfWidth: 2, halfLength: 2, covering, form: 'gable' })
}
