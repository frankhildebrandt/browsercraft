import type { PrefabDesign } from '../../prefabs/island/prefab-design'
import type { Siting } from './siting'

/** Ground levelled to the floor of a site, fading back into the natural relief over `blend` blocks. */
export interface LunarPad {
  readonly halfWidth: number
  readonly halfLength: number
  readonly blend: number
  /** How far in front of the anchor the middle of the pad lies. */
  readonly ahead?: number
  /** How far to the right of the anchor it lies. */
  readonly aside?: number
}

/** A moon design together with the terrain it looks for. Local height 0 is the top of the ground at its anchor. */
export interface LunarPrefab {
  readonly design: PrefabDesign
  readonly siting: Siting
  readonly pads?: readonly LunarPad[]
  /** Quarter turns away from the station, for a site whose flank looks better than its front. */
  readonly turn?: number
  /** How many separate examples a moon may hold; one unless stated. */
  readonly copies?: number
  /** The appearance in which the copies on one moon differ from each other. */
  readonly distinct?: string
}
