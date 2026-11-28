import { diningSet } from '../toolkit/furniture'
import { Block } from '../../../../block-ids'
import type { PrefabBuilder, PrefabChest } from '../../prefab-builder'
import { masonryWall } from '../masonry-wall'
import { slateGable } from '../slate-gable'

interface Quarters { rooms: number; weathered: boolean; tile: number; loot: PrefabChest['loot'] }

/** Lay out the chart room, workshop and optional gated stores beside the tower. */
export function keepersQuarters(p: PrefabBuilder, { rooms, weathered, tile, loot }: Quarters) {
  const { stone, trim, wood } = p.palette
  const wall = { halfSpan: 4, height: 5, stone, plinth: weathered ? Block.MossedAshlar : trim, cornice: trim }
  p.box(-4, 0, -4, 4, 0, 4, wood)
  for (const side of [-1, 1]) {
    p.place(masonryWall, [0, 1, side * 4], wall)
    p.place(masonryWall, [side * 4, 1, 0], wall, 1)
    for (const z of [-2, 2]) p.box(side * 4, 2, z - 1, side * 4, 3, z, Block.CopperWindow + (p.rotation + 1) % 2)
    p.cell(side * 2, 3, 3, Block.CopperLantern)
  }
  p.box(-1, 1, 4, 1, 2, 4, Block.Air)
  p.box(-3, 1, 0, 3, 4, 0, stone)
  for (const x of [-2, 2]) p.box(x, 1, 0, x, 2, 0, Block.Air)
  if (rooms === 3) {
    p.box(0, 1, -3, 0, 4, -1, stone)
    p.cell(2, 1, 0, Block.StoneGate + p.rotation % 2)
  }
  p.box(-3, 1, 1, -3, 2, 2, Block.Bookcase)
  p.place(diningSet, [2, 1, 2], { finish: 'wicker' })
  p.cell(-3, 1, -2, Block.Bench)
  p.cell(-2, 1, -3, Block.Furnace)
  p.cell(-2, 2, -3, Block.CopperLantern)
  p.cell(3, 1, -2, Block.RopeCoil)
  p.treasure(2, 1, -3, loot)
  p.place(slateGable, [0, 0, 0], { width: 4, length: 4, eaves: 6, wall: stone, tile })
}

/** Continue an elevated entrance onto the first natural landing. */
export function landwardSteps(p: PrefabBuilder, { run, drop = 8, stair = Block.SlateAshlarStairs, footing = Block.SlateAshlar }: {
  run: number; drop?: number; stair?: number; footing?: number
}) {
  const stairs = stair + (p.rotation + 2) % 4
  for (let step = 0; step <= drop; step++) {
    const z = run + step, y = -step
    if (p.ground(0, z) >= y) {
      p.access(0, z)
      return
    }
    for (const x of [-1, 0, 1]) p.post(x, y - 1, z, footing)
    p.box(-1, y, z, 1, y, z, stairs)
  }
}
