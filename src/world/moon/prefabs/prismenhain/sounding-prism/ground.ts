import { Block as B } from '../../../../block-ids'
import { resonanceBowlId, type ResonancePitch } from '../../../../../blocks/families/resonance-bowl'
import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'

/** Radius of the pale disc every sounding prism stands on. */
export const DISC = 6

/** Rings of sound frozen into the floor; the outermost one is broken. */
export function ripples(p: IslandPrefab, accent: number) {
  for (let x = -DISC; x <= DISC; x++) for (let z = -DISC; z <= DISC; z++) {
    const ring = Math.round(Math.hypot(x, z))
    if (ring > DISC || ring === DISC && p.roll(10, x, z) < .4) continue
    p.cell(x, 0, z, ring % 2 ? B.MoonIvory : ring === 2 ? accent : B.PolishedObsidian)
  }
}

/** Three bowls at the front that can be struck, low to high from the side the site prefers. */
export function bowls(p: IslandPrefab, descending: boolean) {
  for (const pitch of [0, 1, 2] satisfies ResonancePitch[]) {
    const x = (pitch - 1) * (descending ? -2 : 2)
    p.cell(x, 1, pitch === 1 ? 5 : 4, resonanceBowlId(pitch))
  }
}
