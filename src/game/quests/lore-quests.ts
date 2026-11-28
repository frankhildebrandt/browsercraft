import type { BiomeHistory } from '../npcs/lore/biome-history'
import type { QuestPlace } from './quest-context'
import type { QuestDefinition } from './quest-types'

/** Resolve journal entries against placed landmarks, in prerequisite order. */
export function loreQuests(history: BiomeHistory, places: readonly QuestPlace[], giver: number): QuestDefinition[] {
  const quests: QuestDefinition[] = []
  for (const entry of history.quests) {
    const place = places.find(candidate => candidate.prefab === entry.prefab)
    if (!place || (entry.after && !quests.some(quest => quest.id === entry.after))) continue
    quests.push({
      id: entry.id, after: entry.after, giver, title: entry.title,
      offer: `${entry.question} Im Buch „${history.book.title}“ ist dieser Schauplatz genannt: ${place.name}. Sieh dich dort um und komm wieder zu mir.`,
      reminder: `Suche den Schauplatz „${place.name}“ auf und komm danach wieder zu mir.`,
      thanks: place.stories?.[0] ?? history.stories[0],
      objectives: [{ kind: 'visit', place: place.name, at: place.at, radius: 6 }],
      reward: { taler: 15, items: [] },
    })
  }
  return quests
}
