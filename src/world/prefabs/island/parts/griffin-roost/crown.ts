import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { ROOST, type Masonry } from './tower'

const ring = (x: number, z: number) => x * x + z * z <= ROOST.crown && x * x + z * z > 30

export interface CrownStyle {
  readonly masonry: Masonry
  /** Fabric of the banners under the perches and the wind sock on the landing deck. */
  readonly cloth: number
  /** Which sides carry a perch beam besides the landing deck at the front. */
  readonly perches: readonly ('Links' | 'Rechts' | 'Hinten')[]
}

/**
 * The roost on top of the drum: the stairwell opening in the platform, a straw nest over the newel with a rim
 * against the prevailing wind, a crenellated parapet, perch beams with banners and a railed landing deck.
 */
export function roostCrown(p: PrefabBuilder, { masonry, cloth, perches }: CrownStyle) {
  const y = ROOST.platform
  // The stair comes up along the west side and arrives in the north-west corner.
  p.box(-3, y, -3, -2, y, 1, B.Air)
  p.box(-1, y + 1, -1, -1, y + 1, 1, B.OakFence)
  p.box(-3, y + 1, 2, -2, y + 1, 2, B.OakFence)
  nest(p, y)
  const reach = Math.ceil(Math.sqrt(ROOST.crown))
  for (let x = -reach; x <= reach; x++) for (let z = -reach; z <= reach; z++) {
    if (!ring(x, z) || (Math.abs(x) <= 1 && z > 0)) continue
    p.cell(x, y + 1, z, masonry.body)
    if (Math.abs(x + z) % 2 === 0) p.cell(x, y + 2, z, masonry.band)
  }
  for (const [x, z] of [[5, 3], [-5, 3], [5, -3], [-5, -3]]) p.cell(x, y + 2, z, B.CopperLantern)
  const beams = { Links: [-1, 0], Rechts: [1, 0], Hinten: [0, -1] } as const
  for (const side of perches) perch(p, beams[side], y + 2, cloth)
  landingDeck(p, y, cloth)
  p.workspot('watch', 3, 0, [7, 0], y + 1)
}

function nest(p: PrefabBuilder, y: number) {
  p.box(-1, y, -1, 1, y, 1, B.HayBale)
  p.cell(0, y + 1, 0, B.MoonIvory)
  p.cell(1, y + 1, -1, B.MoonIvory)
  for (let x = -1; x <= 2; x++) p.cell(x, y + 1, 2, B.RootWicker)
  for (let z = -2; z <= 1; z++) p.cell(2, y + 1, z, B.RootWicker)
  p.cell(2, y + 2, 2, B.RootWicker)
}

/** A timber beam through the parapet, long enough for a griffin to grip, with a banner hanging off its end. */
function perch(p: PrefabBuilder, [dx, dz]: readonly [number, number], y: number, cloth: number) {
  for (let r = 5; r <= 9; r++) p.cell(dx * r, y, dz * r, r <= 6 ? B.TarredTimber : p.palette.beam)
  p.box(dx * 9, y - 2, dz * 9, dx * 9, y - 1, dz * 9, cloth)
  p.cell(dx * 9, y + 1, dz * 9, B.OakFence)
}

/** A railed deck cantilevered over the doorway, with timber struts and a wind sock on a pole at its far corner. */
function landingDeck(p: PrefabBuilder, y: number, cloth: number) {
  p.box(-2, y, 7, 2, y, 10, p.palette.wood)
  p.box(-2, y, 7, -2, y, 10, B.TarredTimber)
  p.box(2, y, 7, 2, y, 10, B.TarredTimber)
  for (const x of [-2, 2]) {
    p.box(x, y - 1, 7, x, y - 1, 8, B.TarredTimber)
    p.cell(x, y - 2, 7, B.TarredTimber)
    p.box(x, y + 1, 7, x, y + 1, 10, B.OakFence)
  }
  p.box(-1, y + 1, 10, 1, y + 1, 10, B.OakFence)
  p.box(2, y + 2, 10, 2, y + 4, 10, p.palette.beam)
  p.box(3, y + 3, 10, 4, y + 4, 10, cloth)
  p.cell(2, y + 5, 10, B.CopperLantern)
  p.cell(0, y - 1, 9, B.HangingLantern)
}
