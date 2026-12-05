import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { MAST } from './mast'

/** The moored airship: its nose at the mooring arm, its axis height, half-length and greatest radius. */
export const AIRSHIP = { nose: MAST.deck + 1, axis: MAST.platform + 3, half: 11, radius: 4 } as const

/** Radius of the hull at local `z`: full amidships and drawn in to a blunt nose and a finer tail. */
export const hullRadius = (z: number) => {
  const { nose, half, radius } = AIRSHIP
  const t = (z - nose - half) / half
  return Math.abs(t) > 1 ? -1 : radius * (1 - t * t) ** .45
}

/**
 * A rigid airship moored nose-first to the mast. The hull is a doped skin one block thick round a hollow frame,
 * with four tail fins in a cross and a small gondola slung under the middle.
 */
export function mooredAirship(p: PrefabBuilder, skin: number, fins: number) {
  const { nose, axis, half, radius } = AIRSHIP
  const tail = nose + 2 * half
  const inside = (x: number, y: number, z: number) => Math.hypot(x, y - axis) <= hullRadius(z) + .35
  const r = Math.ceil(radius) + 1
  for (let z = nose; z <= tail; z++) for (let x = -r; x <= r; x++) for (let y = axis - r; y <= axis + r; y++) {
    if (!inside(x, y, z)) continue
    const hollow = inside(x + 1, y, z) && inside(x - 1, y, z) && inside(x, y + 1, z) && inside(x, y - 1, z)
      && inside(x, y, z + 1) && inside(x, y, z - 1)
    if (!hollow) p.cell(x, y, z, skin)
  }
  p.cell(0, axis, nose - 1, B.IronCasement)
  for (let z = tail - 4; z <= tail - 1; z++) {
    const reach = Math.ceil(hullRadius(z)) + (z >= tail - 2 ? 2 : 3)
    for (let d = Math.ceil(hullRadius(z)); d <= reach; d++) {
      for (const [x, y] of [[0, axis + d], [0, axis - d], [d, axis], [-d, axis]]) p.cell(x, y, z, fins)
    }
  }
  gondola(p)
}

/** A slim cabin under the hull with a window band, hung from the keel. */
function gondola(p: PrefabBuilder) {
  const { nose, axis, half, radius } = AIRSHIP
  const mid = nose + half, top = axis - radius - 1
  p.box(-1, top - 2, mid - 3, 1, top, mid + 2, B.IronCasement)
  for (const x of [-1, 1]) p.box(x, top - 1, mid - 2, x, top - 1, mid + 1, B.IronWindow + (p.rotation + 1) % 2)
  p.box(0, top - 1, mid - 3, 0, top - 1, mid - 3, B.IronWindow + p.rotation % 2)
  p.cell(0, top - 3, mid, B.CopperLantern)
}
