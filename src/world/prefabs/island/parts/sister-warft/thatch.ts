import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** Height of the roof surface above the eaves row, `offset` columns from the ridge of a roof over `half`. */
export const thatchRise = (offset: number, half: number) => half - Math.abs(offset)

/**
 * A steep reed roof with its ridge along local Z, centred over walls at x = ±`half`. `y` is the row of the wedge
 * above the walls; the thatch overhangs them by one block. Both gables are closed with the wall's masonry.
 */
export function thatchRoof(p: PrefabBuilder, { half, z0, z1, y, wall }: {
  half: number; z0: number; z1: number; y: number; wall: number
}) {
  for (let x = -half - 1; x <= half + 1; x++) {
    const surface = y + thatchRise(x, half)
    p.box(x, surface - 1, z0 - 1, x, surface - 1, z1 + 1, B.HayBale)
    p.box(x, surface, z0 - 1, x, surface, z1 + 1, reed(p, x))
    if (Math.abs(x) > half) continue
    for (const z of [z0, z1]) p.box(x, y - 1, z, x, Math.max(y - 1, surface - 2), z, wall)
  }
  for (const x of [-half, half]) p.box(x, y - 1, z0, x, y - 1, z1, wall)
}

/** Reed facing for a roof plane falling away from a ridge along local Z. */
export const reed = (p: PrefabBuilder, x: number) => x === 0
  ? B.ThatchRidge + (p.rotation + 1) % 4
  : B.ThatchPitch + (p.rotation + (x < 0 ? 3 : 1)) % 4
