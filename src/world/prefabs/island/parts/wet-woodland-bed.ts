import { Block } from '../../../block-ids'
import type { PrefabBuilder } from '../prefab-builder'

interface WoodlandBed { halfWidth: number; halfLength: number; lining: number; wet: boolean }

/** Depress a patch of woodland and contain its water one course below the deck. */
export function woodlandBed(p: PrefabBuilder, { halfWidth: w, halfLength: l, lining, wet }: WoodlandBed) {
  for (let z = -l - 1; z <= l + 1; z++) for (let x = -w - 1; x <= w + 1; x++) {
    if (Math.abs(x) > w || Math.abs(z) > l || (Math.abs(x) === w && Math.abs(z) === l)) p.post(x, -1, z, lining)
  }
  p.box(-w, -2, -l, w, -2, l, lining)
  for (let z = -l; z <= l; z++) {
    const width = w - Number(Math.abs(z) === l)
    p.box(-width, -1, z, width, 1, z, Block.Air)
    if (wet) p.box(-width, -1, z, width, -1, z, Block.Water)
  }
}
