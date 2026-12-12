import type { IslandBiome } from '../../world/biomes'
import type { Vec3 } from '../../world/grid'
import type { NpcProfile } from '../npcs/npc-census'
import type { QuestDefinition } from './quest-types'

/** A sight of the island that quests can send players to. */
export interface QuestPlace {
  readonly name: string
  readonly at: Vec3
  readonly entrance?: Vec3
  readonly prefab?: string
  readonly stories?: readonly string[]
}

/** What a quest template knows about the giver and its island; `draw` yields seeded numbers in [0, 1). */
export interface QuestContext {
  readonly giver: NpcProfile
  readonly residents: readonly NpcProfile[]
  readonly places: readonly QuestPlace[]
  readonly biome: IslandBiome
  readonly draw: () => number
}

/** A quest before the board gives it its id and giver. */
export type QuestDraft = Omit<QuestDefinition, 'id' | 'giver'>
