import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { HOUSE } from './roof'

/** The waste heap beside the headhouse. A side door opens onto its flat top, and it falls away from there to the ground. */
export function spoilHeap(p: PrefabBuilder, { side }: { side: -1 | 1 }) {
  const wall = HOUSE.half, door = -17
  p.box(side * wall, 1, door, side * wall, 2, door, B.Air)
  p.cell(side * wall, 0, door, B.CedarBoards)
  for (let out = 1; out <= 4; out++) for (let z = door - 2; z <= door + 5; z++) {
    const x = side * (wall + out)
    const distance = Math.max(0, out - 2) + Math.max(0, Math.abs(z - door) - 1)
    if (-distance <= p.ground(x, z)) continue
    p.post(x, -distance, z, (out * 3 + z * 5 + distance) % 4 === 0 ? B.Stone : B.Shale)
    if (-distance < 0) continue
    p.box(x, 1, z, x, 2, z, B.Air)
  }
  p.workspot('mine', side * (wall + 1), door, [side * (wall + 3), door], 1)
}
