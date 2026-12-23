import type { QuestView } from '../game/quests/quest-types'
import { by, el } from './elements'

/**
 * The quests under way in a corner of the play screen, each with its objectives; goods are counted live from the
 * backpack, and a quest whose objectives are all met points the player back to its giver.
 */
export class QuestTracker {
  private readonly root = by('quest-tracker')
  private quests: readonly QuestView[] = []
  private known: ReadonlySet<string> = new Set()

  /** PlayerQuests supplies a new list only on an update or a changed delivery count. */
  track(quests: readonly QuestView[]) {
    if (this.quests === quests) return
    this.quests = quests
    this.root.hidden = !quests.length
    this.root.replaceChildren(el('h3', 'eyebrow', 'Aufträge'), ...quests.map(quest => this.entry(quest)))
    this.known = new Set(quests.map(({ id }) => id))
  }

  /** One quest; a new one lights up for a moment as soon as the tracker is in view. */
  private entry({ id, title, giverName, objectives }: QuestView) {
    const entry = el('section', this.known.has(id) ? 'tracked-quest' : 'tracked-quest new')
    entry.addEventListener('animationend', () => entry.classList.remove('new'), { once: true })
    const ready = objectives.every(({ current, required }) => current >= required)
    const goals = el('ul')
    goals.append(...(ready ? [el('li', 'ready', `Kehre zu ${giverName} zurück.`)] : objectives.map(({ label, current, required }) =>
      el('li', current >= required ? 'done' : '', required > 1 ? `${label} · ${current}/${required}` : label))))
    entry.append(el('strong', '', title), goals)
    return entry
  }
}
