import { Block } from '../../../../block-ids'
import type { PrefabBuilder, PrefabChest } from '../../prefab-builder'
import { terraceSteps } from '../terrace-steps'

/** Continue the public path up a short spur to a guarded ledge away from the main cleft. */
export function needleLanding(p: PrefabBuilder, { w, l, rise, side, loot }: {
  w: number; l: number; rise: number; side: number; loot: PrefabChest['loot']
}) {
  const foot = l - 1, ledge = foot - rise - 1, lane = side * (w - 1)
  for (let x = 0; x <= w - 1; x++) p.post(side * x, 0, foot, Block.GlassScree)
  p.box(0, 1, foot, lane, 3, foot, Block.Air)
  for (let z = ledge + 1; z < foot; z++) p.post(lane, 0, z, Block.ScarRock)
  p.place(terraceSteps, [lane, 0, foot], { rise, width: 1, base: Block.ScarRock, stair: Block.BasaltStairs })
  for (let x = w - 2; x <= w; x++) {
    for (let z = ledge - 2; z <= ledge; z++) p.post(side * x, rise, z, Block.ScarRock)
  }
  p.box(side * (w - 2), rise, ledge - 2, side * w, rise, ledge, Block.SlagBrick)
  p.box(side * (w - 2), rise + 1, ledge - 2, side * w, rise + 3, ledge, Block.Air)
  p.box(side * (w - 2), rise + 1, ledge - 2, side * w, rise + 1, ledge - 2, Block.RidgeHandrail)
  p.cell(side * w, rise + 1, ledge, Block.RidgeHandrail)
  p.cell(side * (w - 2), rise + 1, ledge - 1, Block.SulfurGlass)
  p.treasure(side * w, rise + 1, ledge - 1, loot)
}
