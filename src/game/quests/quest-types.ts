import type { Vec3 } from '../../world/grid'
import type { Stack } from '../inventory'
import type { MobKind } from '../combat/bestiary'

/**
 * Something a quest asks for: goods handed over at the end, a place to reach, a word to pass on to another NPC or a
 * number of mobs of one species to defeat.
 */
export type QuestObjective =
  { readonly kind: 'deliver'; readonly item: number; readonly count: number } |
  { readonly kind: 'visit'; readonly place: string; readonly at: Vec3; readonly radius: number } |
  { readonly kind: 'errand'; readonly npc: number; readonly name: string } |
  { readonly kind: 'slay'; readonly mob: MobKind; readonly name: string; readonly count: number }

/** What a quest pays; hunts also pay experience. */
export interface QuestReward { readonly taler: number; readonly items: readonly Stack[]; readonly xp?: number }

/** A task an NPC of an island hands out, generated from the island seed and its residents. */
export interface QuestDefinition {
  readonly after?: string
  /** Stable id within the island, also the key of the quest's progress. */
  readonly id: string
  /** The NPC who gives the quest and takes it back. */
  readonly giver: number
  readonly title: string
  /** What the giver tells a player when offering the quest. */
  readonly offer: string
  /** What the giver says while the quest is under way. */
  readonly reminder: string
  /** What the giver says when the player completes the quest. */
  readonly thanks: string
  /** What the NPC of an errand says when the player passes the word on. */
  readonly message?: string
  readonly objectives: readonly QuestObjective[]
  readonly reward: QuestReward
}

/** Where a player stands with a quest: offered, under way, done and waiting to be handed in, or completed. */
export type QuestState = 'available' | 'active' | 'ready' | 'done'

/** One objective as a player sees it: a label with how much of it is done, and the goods or the mobs it counts if any. */
export interface ObjectiveView {
  readonly label: string
  readonly current: number
  readonly required: number
  readonly item?: number
  readonly mob?: MobKind
}

/** A quest as the client shows it in the dialogue and in the quest tracker. */
export interface QuestView {
  readonly id: string
  readonly giver: number
  readonly giverName: string
  readonly title: string
  readonly text: string
  readonly state: QuestState
  readonly objectives: readonly ObjectiveView[]
  readonly reward: QuestReward
}
