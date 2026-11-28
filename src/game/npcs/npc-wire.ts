import type { CustomAvatar } from '../../characters/appearance'
import type { Vec3 } from '../../world/grid'
import { choreActivity, WALKING } from './npc-chores'
import type { NpcActivity, NpcChore } from './npc-chores'
import type { NpcRole } from './npc-roles'
import type { NpcMotion } from './npc-walker'

/** What a client needs once to show an NPC: who it is and how it looks. */
export interface NpcCard { readonly id: number; readonly name: string; readonly role: NpcRole; readonly avatar: CustomAvatar }

/** Compact NPC pose: position and yaw rounded to hundredths and what the NPC does, see {@link NpcActivity}. */
export type NpcPose = [id: number, x: number, y: number, z: number, yaw: number, activity: NpcActivity]

const hundredths = (value: number) => Math.round(value * 100) / 100

/** Bring a yaw into (-π, π] so its rounded value only changes when the facing does. */
function wrapYaw(yaw: number) {
  return Math.atan2(Math.sin(yaw), Math.cos(yaw))
}

export function npcPose(id: number, [x, y, z]: Vec3, yaw: number, motion: NpcMotion, chore?: NpcChore): NpcPose {
  const activity = motion === 'Walk' ? WALKING : chore ? choreActivity(chore) : 0
  return [id, hundredths(x), hundredths(y), hundredths(z), hundredths(wrapYaw(yaw)), activity]
}

export const samePose = (a: NpcPose, b: NpcPose) => a.every((value, index) => value === b[index])
