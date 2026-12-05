import type { Vec3 } from '../../world/grid'
import { MOB_MOTION } from './combat-wire'
import type { MobCard, MobMotion, MobPose } from './combat-wire'

/** A mob as the client shows it: its card with the latest confirmed pose. */
export interface MobFigure extends MobCard {
  /** Where its feet stand. */
  readonly position: Vec3
  readonly yaw: number
  readonly motion: MobMotion
  /** Share of its full health, from 0 to 1. */
  readonly health: number
}

/** The mob changes a client receives in one `mobs` message. */
export interface MobChanges { readonly enter?: readonly MobCard[]; readonly poses?: readonly MobPose[]; readonly leave?: readonly number[] }

/** Whether a mob can still be selected and attacked. */
export const mobAlive = ({ motion, health }: Pick<MobFigure, 'motion' | 'health'>) => motion !== MOB_MOTION.dead && health > 0

/** The mobs a client currently sees, kept from the server's enter, pose and leave updates. */
export class MobRoster {
  private readonly cards = new Map<number, MobCard>()
  private readonly shown = new Map<number, MobFigure>()
  private list: readonly MobFigure[] = []

  /** Visible mobs in id order; the array is replaced, never mutated, when an update changes it. */
  get figures() { return this.list }

  get(id: number) { return this.shown.get(id) }

  apply({ enter = [], poses = [], leave = [] }: MobChanges) {
    for (const card of enter) this.cards.set(card.id, card)
    for (const [id, x, y, z, yaw, motion, health] of poses) {
      const card = this.cards.get(id)
      if (card) this.shown.set(id, { ...card, position: [x, y, z], yaw, motion, health: health / 1000 })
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
