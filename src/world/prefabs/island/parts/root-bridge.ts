import { Block } from '../../../block-ids'
import type { IslandPrefab } from '../island-prefab'

export interface CanopyLanding { x: number; z: number; deck: number }

/** Run a three-block stairway from the forest floor to the first platform. */
export function rootApproach(p: IslandPrefab, { x, z, deck }: CanopyLanding) {
  const stair = Block.OakStairs + (p.rotation + 2) % 4
  for (let step = 0; step <= deck + 8; step++) {
    const at = z + 2 + step, y = deck - step
    if ([-1, 0, 1].every(offset => p.ground(x + offset, at) >= y)) {
      if (p.ground(x, at) <= y + 1) p.access(x, at)
      return
    }
    for (const offset of [-1, 0, 1]) {
      p.post(x + offset, y - 1, at, p.palette.beam)
      p.cell(x + offset, y, at, stair)
    }
    if (!(step % 3)) for (const side of [-2, 2]) {
      p.post(x + side, y, at, Block.RootWicker)
      p.cell(x + side, y + 1, at, p.palette.light)
    }
  }
}

/** Connect two platforms with steps and a horizontal turning landing. */
export function rootBridge(p: IslandPrefab, from: CanopyLanding, to: CanopyLanding) {
  const { wood, beam } = p.palette
  const stair = Block.OakStairs + (p.rotation + 2) % 4
  for (const offset of [2, 3]) {
    const z = from.z - offset, y = Math.min(from.deck + offset - 1, to.deck)
    p.box(from.x - 2, y - 1, z, from.x + 2, y - 1, z, Block.RootWicker)
    p.box(from.x - 1, y, z, from.x + 1, y, z, from.deck + offset - 1 <= to.deck ? stair : wood)
    for (const side of [-2, 2]) {
      p.cell(from.x + side, y, z, Block.RootWicker)
      p.cell(from.x + side, y + 1, z, Block.OakFence)
    }
  }
  const z = to.z + 1
  const left = Math.min(from.x, to.x) - 1, right = Math.max(from.x, to.x) + 1
  p.box(left, to.deck, z, right, to.deck, z, wood)
  p.box(left, to.deck - 1, z, right, to.deck - 1, z, Block.RootWicker)
  for (const x of new Set([left, Math.floor((left + right) / 2), right])) p.post(x, to.deck - 2, z, beam)
  for (let x = left; x <= right; x++) {
    if (Math.abs(x - from.x) > 1) p.cell(x, to.deck + 1, z + 1, Block.OakFence)
    if (Math.abs(x - to.x) > 1) p.cell(x, to.deck + 1, z - 1, Block.OakFence)
  }
}
