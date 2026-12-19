import { smoothstep } from 'slop3.js/animation/interpolation'
import { Block as B } from '../../../../block-ids'
import type { Vec3 } from '../../../../grid'
import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'

/** Local rows of the skeleton from the snout to the end of the tail. */
export const SNOUT = 27
export const NECK = 8
export const HEART = 0
export const TAIL = -23
/** Height of the backbone above the chest. */
export const CREST = 14

/** What the bones turned into while they lay here: sound and cracked bone, stained bone near the sand, bright edges. */
export interface Bone { readonly sound: number; readonly cracked: number; readonly stained: number; readonly edge: number }

export const bones = {
  Mondbein: { sound: B.MoonIvory, cracked: B.Limewash, stained: B.Travertine, edge: B.Chalk },
  Kalkspat: { sound: B.LimeRib, cracked: B.CrownLimestone, stained: B.Tuff, edge: B.WhiteSand },
  Grünspan: { sound: B.LimeRib, cracked: B.OxidizedCopper, stained: B.OxidizedCopper, edge: B.Chalk },
} satisfies Record<string, Bone>

/** Bone takes up the colour of the sand it lies in and cracks in patches higher up. */
export const weathered = (p: IslandPrefab, { sound, cracked, stained }: Bone) => (x: number, y: number, z: number) =>
  y + p.roll(10, x, z) * 2.5 < 3 ? stained : p.roll(11 + (y >> 2), x >> 1, z >> 1) < .14 ? cracked : sound

/** Middle of the backbone at a row; the tail swings to the side `sway` and sinks to the ground. */
export function spine(z: number, sway: number): Vec3 {
  const back = Math.max(0, (NECK - z) / (NECK - TAIL))
  return [sway * 6 * back * back, CREST - 11.5 * smoothstep(0, 1, (2 - z) / (2 - TAIL)), z]
}

/** The column a hanging or standing piece uses below the backbone. */
export const spineColumn = (z: number, sway: number) => Math.round(spine(z, sway)[0])
