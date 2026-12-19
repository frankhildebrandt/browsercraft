import { Block as B } from '../../../block-ids'
import type { IslandPrefab } from '../../../prefabs/island/island-prefab'

/** A crystal in three tones: its grown body, a paler facet and the light that shines inside it. */
export interface Mineral { readonly body: number; readonly facet: number; readonly light: number }

const minerals = {
  Aquamarin: { body: B.Rimeglass, facet: B.DiamondOre, light: B.FrostBeacon },
  Citrin: { body: B.FunnelPlate, facet: B.GoldOre, light: B.Glow },
  Rosenquarz: { body: B.RoseMarble, facet: B.MoonIvory, light: B.LitLeyRune },
} satisfies Record<string, Mineral>
export type MineralName = keyof typeof minerals

/** The mineral that grows at a site. */
export function grown(p: IslandPrefab) {
  const name = p.appearance('Kristall', ['Aquamarin', 'Citrin', 'Rosenquarz'])
  return { name, mineral: minerals[name] }
}
