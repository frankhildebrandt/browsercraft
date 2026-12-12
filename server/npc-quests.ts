import type { Inventory } from '../src/game/inventory'
import type { QuestLog } from '../src/game/quests/quest-log'
import { handOver, questState, questView } from '../src/game/quests/quest-progress'
import type { QuestDefinition } from '../src/game/quests/quest-types'
import type { DialogueOption, QuestCommand, QuestTracker, ServerMessage } from '../src/multiplayer/protocol'
import type { Vec3 } from '../src/world/grid'
import type { MobKind } from '../src/game/combat/bestiary'

/** A player who can take on quests: collect mode with a saved character. `changed` runs after goods or rewards moved. */
export interface NpcQuester {
  readonly log: QuestLog
  readonly inventory: Inventory
  readonly purse: { credit(amount: number): boolean }
  changed(): void
  /** Add the experience a hunt pays to the character. */
  gainXp?(amount: number): void
}

const NOT_READY = 'Dieser Auftrag ist noch nicht erledigt.'

const reached = (position: Vec3, at: Vec3, radius: number) =>
  Math.hypot(position[0] - at[0], position[2] - at[2]) <= radius && Math.abs(position[1] - at[1]) <= radius * 2

/**
 * The quests of an island's NPCs as players meet them: which quests an NPC offers, taking them on, reaching their
 * places and errands, handing them in for the reward and the quest tracker of every player.
 */
export class QuestDesk {
  private readonly byId: ReadonlyMap<string, QuestDefinition>

  constructor(private readonly quests: readonly QuestDefinition[], private readonly giverName: (npc: number) => string) {
    this.byId = new Map(quests.map(quest => [quest.id, quest]))
  }

  private unlocked(quest: QuestDefinition, quester: NpcQuester) {
    return !quest.after || quester.log.record(quest.after)?.status === 'done'
  }

  /** The quests of NPC `npc` the player has not completed yet, as dialogue options. */
  options(npc: number, quester: NpcQuester): DialogueOption[] {
    return this.quests.filter(quest => quest.giver === npc && this.unlocked(quest, quester)).flatMap(quest => {
      const state = questState(quest, quester.log.record(quest.id), quester.inventory)
      return state === 'done' ? [] : [{ kind: 'quest' as const, quest: quest.id, title: quest.title, state }]
    })
  }

  /** Pass on the words of the player's errands to NPC `npc`; the NPC's answer to the first one, if any. */
  deliverErrands(npc: number, quester: NpcQuester): string | undefined {
    let answer: string | undefined
    for (const quest of this.underway(quester)) {
      quest.objectives.forEach((objective, index) => {
        if (objective.kind === 'errand' && objective.npc === npc && quester.log.mark(quest.id, index)) answer ??= quest.message
      })
    }
    return answer
  }

  /** Note the quest places the player at `position` has reached; a notice per reached place and the new tracker. */
  explore(position: Vec3, quester: NpcQuester): ServerMessage[] {
    const notices: ServerMessage[] = []
    for (const quest of this.underway(quester)) {
      quest.objectives.forEach((objective, index) => {
        if (objective.kind !== 'visit' || !reached(position, objective.at, objective.radius) || !quester.log.mark(quest.id, index)) return
        notices.push(this.progressNotice(quest, quester, `${objective.place} erreicht.`))
      })
    }
    return notices.length ? [...notices, this.tracker(quester)] : []
  }

  /** Count a defeated mob of species `kind` towards the player's hunts; a notice per finished hunt and the new tracker. */
  slain(kind: MobKind, quester: NpcQuester): ServerMessage[] {
    const notices: ServerMessage[] = []
    let counted = false
    for (const quest of this.underway(quester)) {
      quest.objectives.forEach((objective, index) => {
        if (objective.kind !== 'slay' || objective.mob !== kind) return
        const count = quester.log.count(quest.id, index, objective.count)
        if (count === undefined) return
        counted = true
        if (count >= objective.count) {
          notices.push(this.progressNotice(quest, quester, `${objective.name} besiegt.`, `${quest.title} erledigt.`))
        }
      })
    }
    return counted ? [...notices, this.tracker(quester)] : []
  }

  private progressNotice(quest: QuestDefinition, quester: NpcQuester, progress: string, complete = progress): ServerMessage {
    const ready = questState(quest, quester.log.record(quest.id), quester.inventory) === 'ready'
    return { type: 'notice', message: ready ? `${complete} Kehre zu ${this.giverName(quest.giver)} zurück.` : progress }
  }

  /** Carry out a player's quest command at the giver `npc`; the answers to send, empty for unknown quests. */
  act({ npc, quest: id, action }: QuestCommand, quester: NpcQuester): ServerMessage[] {
    const quest = this.byId.get(id)
    if (!quest || quest.giver !== npc || !this.unlocked(quest, quester)) return []
    if (action === 'accept' && !quester.log.accept(quest.id)) return []
    if (action === 'abandon' && !quester.log.abandon(quest.id)) return []
    if (action === 'complete') {
      const refusal = this.complete(quest, quester)
      if (refusal) return [{ type: 'notice', message: refusal }, this.present(quest, quester)]
    }
    const answer = this.present(quest, quester)
    return action === 'view' ? [answer] : [answer, this.tracker(quester)]
  }

  /** The quests the player has under way, for the quest tracker, and the givers of quests the player has not taken on. */
  tracker(quester: NpcQuester): QuestTracker {
    const offers = [...new Set(this.quests.filter(quest => this.unlocked(quest, quester) && !quester.log.record(quest.id)).map(quest => quest.giver))]
    return { type: 'quests', quests: this.underway(quester).map(quest => this.view(quest, quester)), offers }
  }

  private complete(quest: QuestDefinition, quester: NpcQuester) {
    if (questState(quest, quester.log.record(quest.id), quester.inventory) !== 'ready') return NOT_READY
    const refusal = handOver(quest, quester.inventory)
    if (refusal) return refusal
    quester.purse.credit(quest.reward.taler)
    if (quest.reward.xp) quester.gainXp?.(quest.reward.xp)
    quester.log.complete(quest.id)
    quester.changed()
  }

  private present(quest: QuestDefinition, quester: NpcQuester): ServerMessage {
    return { type: 'npc-quest', npc: quest.giver, quest: this.view(quest, quester) }
  }

  private view(quest: QuestDefinition, quester: NpcQuester) {
    return questView(quest, this.giverName(quest.giver), quester.log.record(quest.id), quester.inventory)
  }

  private underway(quester: NpcQuester) {
    return quester.log.active.flatMap(id => this.byId.get(id) ?? [])
  }
}
