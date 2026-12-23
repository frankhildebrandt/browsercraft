import type { MobKind } from '../combat/bestiary'
import type { QuestView } from './quest-types'

/** The species the quests under way still ask the player to defeat. */
export const questPrey = (quests: readonly QuestView[]): ReadonlySet<MobKind> =>
  new Set(quests.flatMap(({ objectives }) => objectives.flatMap(({ mob, current, required }) => mob && current < required ? [mob] : [])))
