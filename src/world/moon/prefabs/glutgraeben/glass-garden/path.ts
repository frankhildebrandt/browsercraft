import { Block as B } from '../../../../block-ids'
import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { disc } from '../../drawing/disc'
import { FLOOR } from './pavilion'

export const END = 17
/** The middle of the path, swinging to both sides between the pavilion and the edge of the garden. */
export const bend = (z: number) => Math.round(4 * Math.sin(z / 4.5))

const sprouts = [B.CinderThorn, B.GroundSpore, B.VeilMushroom, B.Moonbell]

/** Dark glass slabs three blocks wide with a lit edge, lined with sprouts that never grew up. */
export function path(p: IslandPrefab) {
  for (let z = -END; z <= END; z++) {
    if (Math.abs(z) < FLOOR) continue
    const x = bend(z)
    p.box(x - 1, 0, z, x + 1, 0, z, z % 4 ? B.PolishedObsidian : B.ScorchedKeystone)
    if (z % 4 === 0) for (const side of [-2, 2]) p.cell(x + side, 0, z, B.Glow)
    else for (const side of [-2, 2]) if (p.roll(20, side, z) < .4) p.cell(x + side, 1, z, sprouts[Math.floor(p.roll(21, side, z) * sprouts.length)])
  }
  p.access(bend(END), END)
}

/** A blossom that burst: its stump, a ring of shards and drops that are still warm. */
export function shards(p: PrefabBuilder, petal: number) {
  disc(p, 2, 0, B.GlassScree)
  p.box(0, 1, 0, 0, 3, 0, B.Serpentine)
  for (const [x, z] of [[2, 1], [-1, -2], [-2, 1], [1, 3]]) p.cell(x, 1, z, petal)
  p.box(-5, 1, 0, -2, 1, 0, B.Serpentine)
}
