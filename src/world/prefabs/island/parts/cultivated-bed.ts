import { Block } from '../../../block-ids'
import type { PrefabBuilder } from '../prefab-builder'

/** Retain the garden soil with a stone base and clear headroom above the walks. */
export function gardenSurface(p: PrefabBuilder, { halfWidth: w, depth, finish }: {
  halfWidth: number; depth: number; finish: number
}) {
  for (let z = 0; z < depth; z++) for (let x = -w; x <= w; x++) {
    p.post(x, -1, z, p.palette.stone)
  }
  p.box(-w, 0, 0, w, 0, depth - 1, finish)
  p.box(-w, 1, 0, w, 2, depth - 1, Block.Air)
}

/** Plant the local forage crop in tended rows or leave fallow gaps across the bed. */
export function cultivatedBed(p: PrefabBuilder, { width, depth, worn }: {
  width: number; depth: number; worn: boolean
}) {
  if (width < 1) return
  p.box(0, 0, 0, width - 1, 0, depth - 1, Block.TilledEarth)
  for (let z = 0; z < depth; z++) for (let x = 0; x < width; x++) {
    if (!worn || (x + 2 * z) % 3 !== 2) p.cell(x, 1, z, p.palette.food.block)
  }
  p.workspot('harvest', Math.floor(width / 2), -1, [Math.floor(width / 2), 0], 1)
}
