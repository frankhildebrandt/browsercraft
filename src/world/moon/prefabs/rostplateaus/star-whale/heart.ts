import { Block as B, Item } from '../../../../block-ids'
import type { IslandPrefab } from '../../../../prefabs/island/island-prefab'
import { sculpt } from '../../drawing/sculpt'
import { arc, limb } from '../limbs'
import { CREST, HEART, spineColumn, type Bone } from './skeleton'

const MIDDLE = 8

interface HeartStone { readonly crystal: number; readonly core: number }

export const heartStones = {
  Seelenfeuer: { crystal: B.Rimeglass, core: B.FrostBeacon },
  Rubin: { crystal: B.RubyOre, core: B.Glow },
  Leykristall: { crystal: B.Amethyst, core: B.LitLeyRune },
} satisfies Record<string, HeartStone>

/** The crystal hangs on a chain from the backbone inside its own small cage of ribs. */
export function heart(p: IslandPrefab, bone: Bone, { crystal, core }: HeartStone, sway: number) {
  const x0 = spineColumn(HEART, sway)
  p.box(x0, MIDDLE + 3, HEART, x0, CREST - 2, HEART, B.AnchorChain)
  for (const turn of [0, 1, 2, 4, 5, 6]) {
    const angle = Math.PI * (turn / 4 + .75)
    const dx = Math.cos(angle) * 5, dz = Math.sin(angle) * 5
    limb(p, arc([x0 + dx * .1, CREST - 2, HEART + dz * .1], [x0 + dx * 1.5, MIDDLE, HEART + dz * 1.5], [x0 + dx * .35, 4, HEART + dz * .35]),
      () => .6, () => bone.edge)
  }
  sculpt(p, [x0 - 3, MIDDLE - 4, HEART - 3], [x0 + 3, MIDDLE + 4, HEART + 3], (x, y, z) => {
    const dx = x - x0, dy = y - MIDDLE, dz = z - HEART
    const body = Math.abs(dx) / 2.4 + Math.abs(dy) / 3.6 + Math.abs(dz) / 2.4
    const shard = Math.abs(dx - dy * .5) / 1.2 + Math.abs(dy + .5) / 4 + Math.abs(dz + dy * .4) / 1.2
    if (body <= .75) return core
    if (body <= 1 || shard <= 1) return crystal
  })
}

/** A round stone step with the altar below the heart; the chest stands at its foot on the side of the skull. */
export function altar(p: IslandPrefab, sway: number) {
  const x0 = spineColumn(HEART, sway)
  sculpt(p, [x0 - 4, 0, HEART - 4], [x0 + 4, 1, HEART + 4], (x, y, z) => {
    const r = Math.hypot(x - x0, z - HEART)
    if (y === 0) return r < 4.5 ? B.BasaltBricks : undefined
    return r < 2.6 ? B.BasaltBricks : r < 3.6 ? B.BasaltHalf : undefined
  })
  p.cell(x0, 2, HEART, B.ScorchedKeystone)
  p.cell(x0, 3, HEART, B.ResonanceBowl)
  p.treasure(x0, 2, HEART + 2, [{ id: B.RubyOre, count: 4 }, { id: B.MoonIvory, count: 12 }, { id: Item.GoldIngot, count: 3 }])
}
