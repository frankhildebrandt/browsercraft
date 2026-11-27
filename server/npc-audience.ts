import { samePose } from '../src/game/npcs/npc-wire'
import type { NpcCard, NpcPose } from '../src/game/npcs/npc-wire'
import type { NpcUpdate } from '../src/multiplayer/protocol'
import type { Vec3 } from '../src/world/grid'

/** NPCs a player sees from this far away. */
export const NPC_VIEW_RANGE = 64
/** A seen NPC leaves the view only beyond this distance, so walking along the edge does not flicker. */
export const NPC_LEAVE_RANGE = 72

export interface PresentNpc { readonly card: NpcCard; readonly pose: NpcPose }

const reach = (position: Vec3, [, x, , z]: NpcPose) => Math.hypot(position[0] - x, position[2] - z)

/** Tracks which NPC poses every player has received, so each update only carries what changed for that player. */
export class NpcAudience {
  private readonly known = new Map<string, Map<number, NpcPose>>()

  /** Whether the player `listener` currently sees the NPC `npc`. */
  sees(listener: string, npc: number) { return this.known.get(listener)?.has(npc) ?? false }

  forget(listener: string) { this.known.delete(listener) }

  /** The update that brings the view of `listener` at `position` up to date with `present`, or undefined. */
  update(listener: string, position: Vec3, present: readonly PresentNpc[]): NpcUpdate | undefined {
    const known = this.known.get(listener) ?? new Map<number, NpcPose>()
    this.known.set(listener, known)
    const enter: NpcCard[] = [], poses: NpcPose[] = [], leave: number[] = []
    const current = new Set<number>()
    for (const { card, pose } of present) {
      const distance = reach(position, pose)
      const seen = known.get(card.id)
      if (seen ? distance > NPC_LEAVE_RANGE : distance > NPC_VIEW_RANGE) continue
      current.add(card.id)
      if (!seen) enter.push(card)
      if (!seen || !samePose(seen, pose)) poses.push(pose)
      known.set(card.id, pose)
    }
    for (const id of known.keys()) {
      if (current.has(id)) continue
      known.delete(id)
      leave.push(id)
    }
    if (!enter.length && !poses.length && !leave.length) return
    return { type: 'npcs', ...(enter.length && { enter }), ...(poses.length && { poses }), ...(leave.length && { leave }) }
  }
}
