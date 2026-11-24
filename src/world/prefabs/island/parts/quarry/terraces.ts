import { Block } from '../../../../block-ids'
import type { IslandPrefab } from '../../island-prefab'

/** Cut an open excavation with progressively narrower benches and an uninterrupted stair aisle. */
export function quarryTerraces(p: IslandPrefab, depth: number, offset: number) {
  const { width: w, length: l } = p
  const strata = [Block.ScarRock, Block.Shale, Block.RedDust, Block.Basalt, Block.ScarRock]
  for (let level = 0; level <= depth; level++) {
    const bench = 1 + Math.floor(level / 2)
    p.box(-w, -level, -l, w, -level, l, strata[(level + offset) % strata.length])
    p.box(-w + bench, -level, -l + bench, w - bench, -level, l - bench, Block.Air)
  }
  p.box(-w, -depth - 1, -l, w, -depth - 1, l, Block.ScarRock)
  p.box(-w + 3, -depth - 1, -l + 3, w - 3, -depth - 1, l - 3, Block.RedDust)

  for (let step = 0; step <= depth + 1; step++) {
    const z = l + 1 - step
    p.box(-1, -step + 1, z, 1, 3, z, Block.Air)
    p.box(-1, -depth - 2, z, 1, -step - 1, z, Block.SlagBrick)
    p.box(-1, -step, z, 1, -step, z, Block.BasaltStairs + p.rotation)
  }
  for (let step = 1; step <= 10; step++) {
    const z = l + 1 + step
    if ([-1, 0, 1].every(x => p.ground(x, z) >= -step)) {
      p.access(0, z)
      break
    }
    for (const x of [-1, 0, 1]) {
      p.post(x, -step - 1, z, Block.SlagBrick)
      p.cell(x, -step, z, Block.BasaltStairs + (p.rotation + 2) % 4)
    }
  }
}
