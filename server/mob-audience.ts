import { sameMobPose } from '../src/game/combat/combat-wire'
import type { MobCard, MobPose } from '../src/game/combat/combat-wire'
import { EntityAudience } from './entity-audience'

/** Mobs a player sees from this far away. */
export const MOB_VIEW_RANGE = 72
/** A seen mob leaves the view only beyond this distance, so walking along the edge does not flicker. */
export const MOB_LEAVE_RANGE = 80

export interface PresentMob { readonly card: MobCard; readonly pose: MobPose }

export class MobAudience extends EntityAudience<'mobs', MobCard, MobPose> {
  constructor() { super('mobs', MOB_VIEW_RANGE, MOB_LEAVE_RANGE, sameMobPose) }
}
