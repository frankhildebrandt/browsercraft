import { Block } from '../../../block-ids'
import type { PrefabBuilder } from '../prefab-builder'

/** Keep the keel above the actual seabed and below the safe flood horizon. */
export function cargoDeckLevel(p: PrefabBuilder, length: number) {
  return Math.min(-2, 1 + Math.max(p.ground(0, 0), p.ground(0, 2 - length), p.ground(0, length - 2)))
}

/** Draw a flooded hull with a wide break in one side and a choice of surviving deck sections. */
export function cargoHull(p: PrefabBuilder, { halfWidth: w, halfLength: l, breach, worn, tapered, clearance }: {
  halfWidth: number; halfLength: number; breach: number; worn: boolean; tapered: boolean; clearance: number
}) {
  const { beam, wood } = p.palette
  for (let z = -l; z <= l; z++) {
    const curve = tapered && z < 0 ? 1.45 : 2.6
    const half = w - Math.floor(w * (Math.abs(z) / l) ** curve)
    const frame = z % 3 === 0
    p.box(-half, 1, z, half, clearance, z, Block.Water)
    p.post(0, 0, z, beam)
    p.box(-half, 0, z, half, 0, z, frame ? beam : wood)
    if (half < 1) continue
    for (const side of [-1, 1]) {
      const x = side * half
      if (frame || Math.abs(z) >= l - 1) p.post(x, -1, z, beam)
      const split = side === breach && Math.abs(z) <= 1
      const planking = split ? Block.Water : frame ? beam : wood
      p.cell(x, 1, z, planking)
      p.cell(x, 2, z, worn && !frame ? Block.Water : planking)
    }
    if (Math.abs(z) > 2 && half > 1 && (!worn || frame)) p.box(1 - half, 3, z, half - 1, 3, z, wood)
  }
  p.box(breach * w, 1, -1, breach * (w + 1), 3, 1, Block.Water)
  p.box(0, 1, -l, 0, worn ? 2 : 3, -l, beam)
  p.box(-1, 1, l - 1, 1, 1, l - 1, Block.TarredTimber)
  p.box(0, 1, 3 - l, 0, worn ? 4 : 6, 3 - l, beam)
  if (!worn) p.box(-1, 5, 3 - l, 1, 5, 3 - l, beam)
  p.cell(breach * w, 0, -2, Block.Driftwood)
}
