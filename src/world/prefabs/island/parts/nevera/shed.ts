import { Block as B, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { slateGable } from '../slate-gable'

/** Set the drying rack, churn chest and snow tools under an open-front larch roof. */
export function toolshed(p: PrefabBuilder, long: boolean) {
  const end = long ? 5 : 3
  for (let x = -3; x <= 3; x++) for (let z = -end; z <= end; z++) p.post(x, 0, z, B.Granite)
  p.box(-3, 0, -end, 3, 0, end, B.LarchParquet)
  p.box(-3, 1, -end, 3, 4, end, B.Air)
  p.box(-3, 1, -end, 3, 3, -end, B.LarchBoards)
  for (const x of [-3, 3]) {
    p.box(x, 1, -end, x, 1, end - 1, B.MossCobble)
    for (const z of [-end, 0, end]) p.box(x, 1, z, x, 4, z, B.LarchLog)
    p.box(x, 4, -end, x, 4, end, B.LarchBoards)
  }
  p.place(slateGable, [0, 0, 0], { width: 4, length: end + 1, eaves: 5, wall: B.LarchBoards, flatCourse: B.SlateShingleHalf })
  p.box(-2, 1, -end + 1, 2, 1, -end + 1, B.LarchBoards)
  for (const x of [-2, 0, 2]) p.cell(x, 2, -end + 1, x === 0 ? B.RopeCoil : B.CeramicJug)
  p.cell(2, 1, 0, B.HayBale)
  p.cell(2, 2, 0, B.RopeCoil)
  p.treasure(-2, 1, 0, [{ id: B.MilkChurn, count: 1 }, { id: Item.Shovel, count: 1 }])
  p.cell(-2, 3, -end + 1, B.CopperLantern)
}
