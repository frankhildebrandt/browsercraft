import type { ObjectiveView, QuestView } from './quest-types'

const line = ({ label, current, required }: ObjectiveView) => `${label}: ${current}/${required}`

/** What the player has just got further with between two states of the quests under way, one line for every objective. */
export function questGains(before: readonly QuestView[], after: readonly QuestView[]): string[] {
  const known = new Map(before.map(quest => [quest.id, quest]))
  return after.flatMap(({ id, objectives }) => {
    const past = known.get(id)
    return past ? objectives.filter(({ current }, index) => current > (past.objectives[index]?.current ?? current)).map(line) : []
  })
}
