import type { Inventory } from '../inventory'
import { questMarks, type QuestMark } from './quest-marks'
import type { QuestView } from './quest-types'

interface QuestDisplay {
  readonly quests: readonly QuestView[]
  readonly marks: ReadonlyMap<number, QuestMark>
}

/** The tracker and the marks over residents share one live count per requested item. */
export class PlayerQuests {
  private quests: readonly QuestView[] = []
  private offers: readonly number[] = []
  private current: QuestDisplay = { quests: [], marks: new Map() }
  private readonly goods = new Map<number, { item: number; required: number; count: number }>()
  private dirty = false

  /** Whether `quests` hold a new quest, or one that became ready to hand in, compared to the ones known so far. */
  advanced(quests: readonly QuestView[]) {
    const known = new Map(this.quests.map(({ id, state }) => [id, state]))
    return quests.some(({ id, state }) => !known.has(id) || state === 'ready' && known.get(id) !== 'ready')
  }

  /** Whether an NPC just paid out a quest that was under way. */
  rewarded({ id, state }: QuestView) { return state === 'done' && this.quests.some(quest => quest.id === id) }

  update(quests: readonly QuestView[], offers: readonly number[]) {
    this.quests = quests
    this.offers = offers
    this.dirty = true
    this.goods.clear()
    for (const quest of quests) for (const { item, required } of quest.objectives) {
      if (item === undefined) continue
      const previous = this.goods.get(item)
      if (!previous || previous.required < required) this.goods.set(item, { item, required, count: 0 })
    }
  }

  /** Keep both references stable on unchanged frames, including when the backpack exceeds a delivery target. */
  display(stock: Pick<Inventory, 'count'>): QuestDisplay {
    for (const entry of this.goods.values()) {
      const count = Math.min(entry.required, stock.count(entry.item))
      if (entry.count === count) continue
      entry.count = count
      this.dirty = true
    }
    if (!this.dirty) return this.current
    this.dirty = false
    const quests = this.goods.size ? this.quests.map(quest => ({ ...quest, objectives: quest.objectives.map(goal =>
      goal.item === undefined ? goal : { ...goal, current: Math.min(goal.required, this.goods.get(goal.item)!.count) }) })) : this.quests
    const marks = questMarks(this.offers, quests)
    const previous = this.current.marks
    let same = previous.size === marks.size
    for (const [npc, mark] of marks) if (previous.get(npc) !== mark) { same = false; break }
    this.current = { quests, marks: same ? previous : marks }
    return this.current
  }
}
