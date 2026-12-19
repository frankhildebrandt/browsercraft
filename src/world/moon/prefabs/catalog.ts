import type { MoonBiome } from '../biomes'
import eisnadeln from './eisnadeln'
import glutgraeben from './glutgraeben'
import kratermeer from './kratermeer'
import type { LunarPrefab } from './lunar-prefab'
import prismenhain from './prismenhain'
import rostplateaus from './rostplateaus'

/** Sites of every moon in placement order: the landmark first, small repeated finds last. */
export const moonPrefabs: Readonly<Record<MoonBiome, readonly LunarPrefab[]>> = {
  kratermeer, eisnadeln, glutgraeben, prismenhain, rostplateaus,
}
