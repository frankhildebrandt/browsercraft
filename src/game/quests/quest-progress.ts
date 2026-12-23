import type { Inventory, Stack } from '../inventory'
import { goodsLabel } from './quest-deliveries'
import type { QuestRecord } from './quest-log'
import type { ObjectiveView, QuestDefinition, QuestObjective, QuestState, QuestView } from './quest-types'

type Stock = Pick<Inventory, 'count'>

const NO_ROOM = 'Für die Belohnung ist in deinem Rucksack kein Platz.'
const MISSING = 'Dir fehlt noch etwas für diesen Auftrag.'

function objectiveView(objective: QuestObjective, reached: boolean, stock: Stock, slain = 0): ObjectiveView {
  if (objective.kind === 'deliver') {
    const { item, count } = objective
    return { label: `Bringe ${goodsLabel(item, count)}`, current: Math.min(count, stock.count(item)), required: count, item }
  }
  if (objective.kind === 'slay') {
    return { label: `Besiege ${objective.name}`, current: Math.min(objective.count, slain), required: objective.count, mob: objective.mob }
  }
  const label = objective.kind === 'visit' ? `Besuche ${objective.place}` : `Richte ${objective.name} Grüße aus`
  return { label, current: Number(reached), required: 1 }
}

/**
 * Every objective of `quest` with how far the player got: goods count from the backpack, places and errands once
 * reached, mobs as they are defeated. A quest that was handed in stays fulfilled, though its goods are gone.
 */
export function objectiveViews(quest: QuestDefinition, record: QuestRecord | undefined, stock: Stock): ObjectiveView[] {
  return quest.objectives.map((objective, index) => {
    const view = objectiveView(objective, record?.marks.includes(index) ?? false, stock, record?.tally?.[index])
    return record?.status === 'done' ? { ...view, current: view.required } : view
  })
}

/** Where the player stands with `quest`, given its record in the player's log and the goods the player carries. */
export function questState(quest: QuestDefinition, record: QuestRecord | undefined, stock: Stock): QuestState {
  if (!record) return 'available'
  if (record.status === 'done') return 'done'
  return objectiveViews(quest, record, stock).every(({ current, required }) => current >= required) ? 'ready' : 'active'
}

/** What the giver says about `quest` in the state the player is in. */
function questText(quest: QuestDefinition, state: QuestState) {
  if (state === 'available') return quest.offer
  if (state === 'active') return quest.reminder
  return quest.thanks
}

/** The quest as the client shows it to the player. */
export function questView(quest: QuestDefinition, giverName: string, record: QuestRecord | undefined, stock: Stock): QuestView {
  const state = questState(quest, record, stock)
  const { id, giver, title, reward } = quest
  return { id, giver, giverName, title, text: questText(quest, state), state, objectives: objectiveViews(quest, record, stock), reward }
}

const deliveries = (quest: QuestDefinition): Stack[] =>
  quest.objectives.flatMap(objective => objective.kind === 'deliver' ? [{ id: objective.item, count: objective.count }] : [])

/**
 * Hand over the goods of `quest` and put its reward items into `inventory`, all or nothing. Returns why it failed, or
 * undefined after the exchange; Taler are paid by the caller.
 */
export function handOver(quest: QuestDefinition, inventory: Inventory): string | undefined {
  const goods = deliveries(quest)
  if (goods.some(({ id, count }) => inventory.count(id) < count)) return MISSING
  const [first, ...rest] = quest.reward.items
  if (!first) {
    for (const { id, count } of goods) inventory.remove(id, count)
    return
  }
  const slots = inventory.plan(goods, first, ...rest)
  if (!slots) return NO_ROOM
  inventory.restore(slots)
}
