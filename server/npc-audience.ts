import { samePose } from '../src/game/npcs/npc-wire'
import type { NpcCard, NpcPose } from '../src/game/npcs/npc-wire'
import { EntityAudience } from './entity-audience'

/** NPCs a player sees from this far away. */
export const NPC_VIEW_RANGE = 64
/** A seen NPC leaves the view only beyond this distance, so walking along the edge does not flicker. */
export const NPC_LEAVE_RANGE = 72

export interface PresentNpc { readonly card: NpcCard; readonly pose: NpcPose }

export class NpcAudience extends EntityAudience<'npcs', NpcCard, NpcPose> {
  constructor() { super('npcs', NPC_VIEW_RANGE, NPC_LEAVE_RANGE, samePose) }
}
