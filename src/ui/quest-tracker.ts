import type { Inventory } from '../game/inventory'
import type { ObjectiveView, QuestView } from '../game/quests/quest-types'
import { by, el } from './elements'

/** An objective with goods counted from what the player carries right now. */
export function liveObjective(objective: ObjectiveView, stock: Pick<Inventory, 'count'>): ObjectiveView {
  if (objective.item === undefined) return objective
  return { ...objective, current: Math.min(objective.required, stock.count(objective.item)) }
}

/**
 * The quests under way in a corner of the play screen, each with its objectives; goods are counted live from the
 * backpack, and a quest whose objectives are all met points the player back to its giver.
 */
export class QuestTracker {
  private readonly root = by('quest-tracker')
  private quests: readonly QuestView[] = []
  private signature = ''

  /** Replace the tracked quests with those the server reported. */
  track(quests: readonly QuestView[]) {
    this.quests = quests
    this.signature = ''
  }

  /** Redraw when a quest or one of its counts changed. */
  update(stock: Pick<Inventory, 'count'>) {
    const quests = this.quests.map(quest => ({ ...quest, objectives: quest.objectives.map(objective => liveObjective(objective, stock)) }))
    const signature = JSON.stringify(quests.map(({ id, objectives }) => [id, objectives.map(({ current }) => current)]))
    if (signature === this.signature) return
    this.signature = signature
    this.root.hidden = !quests.length
    this.root.replaceChildren(el('h3', 'eyebrow', 'Aufträge'), ...quests.map(quest => this.entry(quest)))
  }

  private entry({ title, giverName, objectives }: QuestView) {
    const entry = el('section', 'tracked-quest')
    const ready = objectives.every(({ current, required }) => current >= required)
    const goals = el('ul')
    goals.append(...(ready ? [el('li', 'ready', `Kehre zu ${giverName} zurück.`)] : objectives.map(({ label, current, required }) =>
      el('li', current >= required ? 'done' : '', required > 1 ? `${label} · ${current}/${required}` : label))))
    entry.append(el('strong', '', title), goals)
    return entry
  }
}
