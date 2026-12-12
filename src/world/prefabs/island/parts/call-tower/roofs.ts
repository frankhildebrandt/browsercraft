import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

export interface RoofSkin {
  readonly shell: number
  readonly pitch: number
  /** Corner piece for the hips. It slopes diagonally, so its edges meet the wedges of both sides without a step. */
  readonly hip: number
}

/** One ring of eaves: height and half-width of its lowest course and half-width of the shaft wall it leans on. */
export interface Tier { readonly y: number; readonly eave: number; readonly wall: number }

/**
 * Six skirts between the fire hall and the spire. Each starts one block above the top course of the one below, so
 * only a single course of wall shows between them and the tower reads as a cedar made of roofs.
 */
export const TIERS: readonly Tier[] = [
  { y: 6, eave: 8, wall: 5 }, { y: 9, eave: 7, wall: 5 },
  { y: 12, eave: 6, wall: 4 }, { y: 15, eave: 6, wall: 4 },
  { y: 18, eave: 5, wall: 3 }, { y: 22, eave: 4, wall: 2 },
]

/** Eaves of the pyramid roof that closes the tower as its seventh roof. */
export const SPIRE = { y: 25, eave: 3 } as const

/** Bearing of a hip piece that rises from the corner at (`x`, `z`) towards the axis, in clockwise quarter turns. */
const hipBearing = (x: number, z: number) => x < 0 ? z < 0 ? 0 : 3 : z < 0 ? 1 : 2

/** A ring of roof from its eaves up to the wall, one wedge on a closed shell for every course. */
function skirt(p: PrefabBuilder, skin: RoofSkin, { y, eave, wall }: Tier) {
  for (let x = -eave; x <= eave; x++) for (let z = -eave; z <= eave; z++) {
    const ax = Math.abs(x), az = Math.abs(z)
    const rise = eave - Math.max(ax, az)
    if (Math.max(ax, az) <= wall) continue
    if (rise > 0) p.cell(x, y + rise - 1, z, skin.shell)
    const uphill = ax > az ? x > 0 ? 1 : 3 : z > 0 ? 2 : 0
    const tile = ax === az ? skin.hip + (p.rotation + hipBearing(x, z)) % 4 : skin.pitch + (p.rotation + uphill) % 4
    p.cell(x, y + rise, z, tile)
  }
}

/** The stacked skirts and the pyramid under the spire. */
export function sevenRoofs(p: PrefabBuilder, skin: RoofSkin) {
  for (const tier of TIERS) skirt(p, skin, tier)
  skirt(p, skin, { ...SPIRE, wall: 0 })
  const tip = SPIRE.y + SPIRE.eave
  p.cell(0, tip - 1, 0, skin.shell)
  p.cell(0, tip, 0, B.GreenCeramic)
}
