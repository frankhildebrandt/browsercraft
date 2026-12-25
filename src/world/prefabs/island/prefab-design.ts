import type { IslandPrefab } from './island-prefab'
import type { PrefabProfile } from './prefab-profile'
import type { NpcRole } from '../../../game/npcs/npc-roles'

export type PrefabSite = 'field' | 'forest' | 'mountain' | 'shore' | 'shallows' | 'reef' | 'urban'
type PrefabShape = (prefab: IslandPrefab) => void

export interface PrefabLore { readonly stories: readonly string[] }

export interface PrefabDesign {
  readonly lore: PrefabLore
  /** Stable identifier used to seed the generated shape. */
  readonly id: string
  readonly name: string
  readonly family: string
  readonly site: PrefabSite
  readonly profile: PrefabProfile
  /** Starting offset in the biome's trim cycle. */
  readonly trimOffset: number
  /** Underground landmarks claim only excavated volumes and expose only their surface entrance in the overview. */
  readonly underground?: true
  /** Keep a terrain-integrated landmark at its authored site even without a link to the trail network. */
  readonly fixedSite?: true
  /** Search remaining ground after initial placement (true) or after the established trail network is complete. */
  readonly infill?: true | 'afterTrails'
  /** Allow several separately connected examples of a late design on the same island. */
  readonly repeatable?: true
  /** Probability that a late discovery searches for a site on this island. */
  readonly islandChance?: number
  /** Generator version that introduced a late design. Older islands keep their sites. */
  readonly since?: number
  readonly landmark?: true
  /** People living and working here, one NPC per entry; traders among them open a stall. */
  readonly residents?: readonly NpcRole[]
  readonly shape: PrefabShape
}

export function definePrefab(design: Omit<PrefabDesign, 'shape'>, shape: PrefabShape): PrefabDesign {
  return { ...design, shape }
}
