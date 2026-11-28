import type { Pose } from '../player'
import { activityChore, WALKING } from './npc-chores'
import type { NpcChore } from './npc-chores'
import type { NpcMotion } from './npc-walker'
import type { NpcCard, NpcPose } from './npc-wire'

/** An NPC as the client shows it: its card with the latest confirmed pose. */
export interface NpcFigure extends NpcCard {
  readonly pose: Pose
  readonly motion: NpcMotion
  /** The chore the NPC works at, whose rhythm the client plays with work swings. */
  readonly chore?: NpcChore
  readonly strike: 0
}

/** The NPC changes a client receives in one `npcs` message. */
export interface NpcChanges { readonly enter?: readonly NpcCard[]; readonly poses?: readonly NpcPose[]; readonly leave?: readonly number[] }

function figure(card: NpcCard, [, x, y, z, yaw, activity]: NpcPose): NpcFigure {
  const chore = activityChore(activity)
  return { ...card, pose: { position: [x, y, z], yaw, pitch: 0 }, motion: activity === WALKING ? 'Walk' : 'Idle', strike: 0,
    ...(chore && { chore }) }
}

/** The NPCs a client currently sees, kept from the server's enter, pose and leave updates. */
export class NpcRoster {
  private readonly cards = new Map<number, NpcCard>()
  private readonly shown = new Map<number, NpcFigure>()
  private list: readonly NpcFigure[] = []

  /** Visible NPCs in id order; the array is replaced, never mutated, when an update changes it. */
  get figures() { return this.list }

  apply({ enter = [], poses = [], leave = [] }: NpcChanges) {
    for (const card of enter) this.cards.set(card.id, card)
    for (const pose of poses) {
      const card = this.cards.get(pose[0])
      if (card) this.shown.set(card.id, figure(card, pose))
    }
    for (const id of leave) {
      this.cards.delete(id)
      this.shown.delete(id)
    }
    this.list = [...this.shown.values()].sort((a, b) => a.id - b.id)
  }

  clear() {
    this.cards.clear()
    this.shown.clear()
    this.list = []
  }
}
