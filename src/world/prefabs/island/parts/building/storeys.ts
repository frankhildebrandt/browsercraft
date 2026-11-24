import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import type { BuildingPlan } from './plan'

type StoreyPlan = Pick<BuildingPlan, 'w' | 'l' | 'floors' | 'storey' | 'floor' | 'stair' | 'boards' | 'roof'>

/** Connect each landing with real half-step stairs and leave headroom above the flight. */
export function storeys(p: PrefabBuilder, { w, l, floors, storey, floor, stair, boards, roof }: StoreyPlan) {
  const last = floors * storey
  for (let y = storey; y <= last; y += storey) {
    const roofAccess = y === last && roof === 'Dachgarten'
    const end = y === last && !roofAccess
    if (end && (roof === 'Glasdach' || roof === 'Sägezahn')) continue
    p.box(-w + 1, y, -l + 1, w - 1, y, l - 1, floor)
    if (end) continue
    const x = y / storey % 2 === 1 ? w - 2 : w - 3
    const z = -l + 2
    const base = y - storey
    p.box(x, y, z, x + 1, y, z + storey - 1, Block.Air)
    p.box(x, y + 1, z + storey, x, y + 2, z + storey, Block.Air)
    p.box(x, base + 1, z - 1, x, base + 2, z - 1, Block.Air)
    for (let step = 0; step < storey; step++) {
      const height = base + step + 1
      if (step > 0) p.box(x, base + 1, z + step, x, height - 1, z + step, boards)
      p.cell(x, height, z + step, stair + p.rotation)
      p.box(x, height + 1, z + step, x, height + 3, z + step, Block.Air)
      if (roofAccess && step > 0) p.cell(x - 1, y + 1, z + step, Block.IronFence)
    }
  }
}
