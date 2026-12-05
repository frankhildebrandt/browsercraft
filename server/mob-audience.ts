import { sameMobPose } from '../src/game/combat/combat-wire'
import type { MobCard, MobPose } from '../src/game/combat/combat-wire'
import type { MobUpdate } from '../src/multiplayer/protocol'
import type { Vec3 } from '../src/world/grid'

/** Mobs a player sees from this far away. */
export const MOB_VIEW_RANGE = 72
/** A seen mob leaves the view only beyond this distance, so walking along the edge does not flicker. */
export const MOB_LEAVE_RANGE = 80

export interface PresentMob { readonly card: MobCard; readonly pose: MobPose }

const reach = (position: Vec3, [, x, , z]: MobPose) => Math.hypot(position[0] - x, position[2] - z)

/** Tracks which mob poses every player has received, so each update only carries what changed for that player. */
export class MobAudience {
  private readonly known = new Map<string, Map<number, MobPose>>()

  /** Whether the player `listener` currently sees the mob `mob`. */
  sees(listener: string, mob: number) { return this.known.get(listener)?.has(mob) ?? false }

  forget(listener: string) { this.known.delete(listener) }

  /** The update that brings the view of `listener` at `position` up to date with `present`, or undefined. */
  update(listener: string, position: Vec3, present: readonly PresentMob[]): MobUpdate | undefined {
    const known = this.known.get(listener) ?? new Map<number, MobPose>()
    this.known.set(listener, known)
    const enter: MobCard[] = [], poses: MobPose[] = [], leave: number[] = []
    const current = new Set<number>()
    for (const { card, pose } of present) {
      const distance = reach(position, pose)
      const seen = known.get(card.id)
      if (seen ? distance > MOB_LEAVE_RANGE : distance > MOB_VIEW_RANGE) continue
      current.add(card.id)
      if (!seen) enter.push(card)
      if (!seen || !sameMobPose(seen, pose)) poses.push(pose)
      known.set(card.id, pose)
    }
    for (const id of known.keys()) {
      if (current.has(id)) continue
      known.delete(id)
      leave.push(id)
    }
    if (!enter.length && !poses.length && !leave.length) return
    return { type: 'mobs', ...(enter.length && { enter }), ...(poses.length && { poses }), ...(leave.length && { leave }) }
  }
}
