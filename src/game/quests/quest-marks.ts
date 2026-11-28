import type { Inventory } from '../inventory'
import type { QuestView } from './quest-types'

/** The mark above an NPC's head: a new quest, a quest ready to hand in, or a quest still under way. */
export type QuestMark = 'available' | 'ready' | 'active'

/** Marks that outrank others on the same NPC: something to hand in first, then something new. */
const rank: Readonly<Record<QuestMark, number>> = { ready: 3, available: 2, active: 1 }

/** Whether every objective of `quest` is met, counting goods from `stock` as the player carries them now. */
function complete({ objectives }: QuestView, stock: Pick<Inventory, 'count'>) {
  return objectives.every(({ current, required, item }) => (item === undefined ? current : Math.min(required, stock.count(item))) >= required)
}

/**
 * The quest mark of every NPC that has one for the player: `offers` are the givers with quests the player has not
 * taken on, `quests` the ones under way, which are ready once all their objectives are met.
 */
export function questMarks(offers: readonly number[], quests: readonly QuestView[], stock: Pick<Inventory, 'count'>): Map<number, QuestMark> {
  const marks = new Map<number, QuestMark>()
  const set = (npc: number, mark: QuestMark) => {
    const current = marks.get(npc)
    if (!current || rank[mark] > rank[current]) marks.set(npc, mark)
  }
  for (const npc of offers) set(npc, 'available')
  for (const quest of quests) set(quest.giver, complete(quest, stock) ? 'ready' : 'active')
  return marks
}
