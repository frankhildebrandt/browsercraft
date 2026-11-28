import type { Inventory } from '../inventory'
import { questMarks } from './quest-marks'
import type { QuestMark } from './quest-marks'
import type { QuestView } from './quest-types'

/**
 * What the client knows about the player's quests on the current island: the quests under way and the NPCs with
 * quests to take on, as the server last reported them. Marks are recomputed from the backpack and keep their
 * identity while nothing changed, so the renderer only redraws on a change.
 */
export class PlayerQuests {
  private quests: readonly QuestView[] = []
  private offers: readonly number[] = []
  private current: ReadonlyMap<number, QuestMark> = new Map()
  private signature = ''

  update(quests: readonly QuestView[], offers: readonly number[]) {
    this.quests = quests
    this.offers = offers
  }

  /** The quest mark of every NPC that has one, counting goods from `stock`. */
  marks(stock: Pick<Inventory, 'count'>): ReadonlyMap<number, QuestMark> {
    const marks = questMarks(this.offers, this.quests, stock)
    const signature = JSON.stringify([...marks])
    if (signature !== this.signature) {
      this.signature = signature
      this.current = marks
    }
    return this.current
  }
}
