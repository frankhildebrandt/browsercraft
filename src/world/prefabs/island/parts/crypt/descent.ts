import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { lancet } from '../lancet'

/** Connect a raised stone entrance and its lower gallery with two walkable stair runs. */
export function cryptDescent(p: PrefabBuilder, { length, depth, worn }: { length: number; depth: number; worn: boolean }) {
  const entry = length + 1
  const { rotation } = p
  for (let step = 0; step <= depth + 4; step++) {
    const z = entry - step, y = 3 - step
    p.box(-1, y + 1, z, 1, y + 4, z, Block.Air)
    for (const x of [-1, 0, 1]) p.post(x, y - 1, z, Block.CryptMasonry)
    p.box(-1, y, z, 1, y, z, Block.CryptStairs + rotation)
    if (step > 0 && step <= 4) {
      for (const x of [-2, 2]) {
        p.post(x, y + 1, z, Block.CryptMasonry)
        p.cell(x, y + 2, z, Block.OssuaryRelief)
      }
    }
  }
  for (const x of [-2, 2]) {
    p.post(x, 3, entry, worn ? Block.MossedAshlar : Block.ArcadePier)
    p.cell(x, 4, entry, Block.Witchglass)
  }
  for (const x of [-3, 3]) p.post(x, 3, entry, Block.CryptMasonry)
  p.place(lancet, [0, 4, entry], { halfSpan: 3, shoulder: 2 })

  for (let step = 0; step < 12; step++) {
    const z = entry + 1 + step, y = 3 - step
    if (p.ground(0, z) >= y) {
      p.access(0, z)
      break
    }
    for (const x of [-1, 0, 1]) p.post(x, y - 1, z, Block.CryptMasonry)
    p.box(-1, y, z, 1, y, z, Block.CryptStairs + (rotation + 2) % 4)
  }
}
