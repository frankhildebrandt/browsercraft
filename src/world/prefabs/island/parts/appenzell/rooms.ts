import { Block as B } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'
import { terraceSteps } from '../terrace-steps'
import { diningSet } from '../toolkit/furniture'

/** A straight stair against the outer wall leads from the Stube into the sleeping chamber. */
export function livingRooms(p: IslandPrefab) {
  p.box(-10, 4, -4, 0, 4, 4, B.LarchParquet)
  p.place(terraceSteps, [-10, 0, 2], { rise: 4, width: 2, base: B.LarchBoards, stair: B.OakStairs })
  p.box(-8, 5, 0, -8, 5, 1, B.LarchFence)
  p.place(diningSet, [-5, 1, 3], { finish: 'wood', paired: true })
  p.cell(-5, 2, 3, B.PlaceSetting)
  p.cell(-5, 1, -3, B.Bench)
  p.cell(-4, 1, -3, B.Furnace)
  p.box(-4, 2, -3, -4, 3, -3, B.GreenCeramic)
  p.cell(-4, 3, -4, B.GreenCeramic)
  p.cell(-4, 3, 0, B.HangingLantern)
  p.bed(-7, 5, 1, 2)
  p.cell(-7, 5, 2, B.Bookcase)
  p.cell(-7, 6, 2, B.CeramicJug)
  p.treasure(-2, 5, -3, [{ id: B.CanvasLinen, count: 3 }, { id: B.WindgrainLoaf, count: 2 }])
}

/** The cart aisle links the open barn door and the passage to the house. */
export function hayBarn(p: IslandPrefab, end: number, front: number) {
  p.box(1, 1, -1, 1, 3, 0, B.Air)
  for (const x of [3, end - 2]) {
    p.box(x, 1, -4, x + 1, 1, -3, B.HayBale)
    p.cell(x, 2, -4, B.HayBale)
    p.box(x, 1, -2, x + 1, 1, -2, B.LarchFence)
  }
  p.box(2, 4, -4, end - 1, 4, -2, B.LarchBoards)
  p.box(3, 1, -2, 3, 3, -2, B.LarchLog)
  p.box(3, 1, -1, 3, 4, -1, B.LarchLadder + (p.rotation + 2) % 4)
  p.cell(end - 1, 5, -3, B.HayBale)
  p.cell(end - 2, 5, -3, B.RopeCoil)
  p.cell(end - 1, 1, front - 2, B.FreightCrate)
  p.cell(2, 1, front - 1, B.CeramicJug)
}
