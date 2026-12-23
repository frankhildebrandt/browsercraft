import type { AbilityId } from '../src/game/combat/abilities'
import type { MobKind, MobSpecies } from '../src/game/combat/bestiary'
import type { MobMotion } from '../src/game/combat/combat-wire'
import type { Fighter } from '../src/game/combat/fighter'
import type { ThreatTable } from '../src/game/combat/threat'
import type { Vec3 } from '../src/world/grid'

interface MobCast { ability: AbilityId; until: number; total: number; target?: string; center: Vec3 | null }

/** A mob in the room; times are seconds on the room's combat clock. */
export interface Mob {
  readonly id: number
  readonly kind: MobKind
  readonly species: MobSpecies
  readonly level: number
  readonly body: { readonly radius: number; readonly height: number }
  readonly fighter: Fighter
  readonly threat: ThreatTable
  readonly home: Vec3
  /** Called by an ability: it does not come back after its death. */
  readonly summoned: boolean
  /** The mob that called it; its helpers leave with it. */
  readonly owner?: number
  position: Vec3
  yaw: number
  health: number
  state: 'idle' | 'fight' | 'flee' | 'evade' | 'dead'
  motion: MobMotion
  target?: string
  cast?: MobCast
  swingAt: number
  phase: number
  fightStart: number
  phaseStart: number
  readonly uses: Map<AbilityId, number>
  fled: boolean
  /** Until when it runs from a fight, or since when it retreats or lies dead. */
  since: number
  /** Seconds it has been unable to reach or attack its target. */
  stuck: number
  path?: Vec3[]
  pathAt: number
  roamAt: number
  lookAt: number
  /** When to make sure again that the columns around it are loaded. */
  loadAt: number
  /** Thinking, because a player is near or it fights. */
  awake: boolean
}

/** Blocks between two places, whatever their height. */
export const horizontal = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2])
/** The yaw that looks from one place to another. */
export const heading = (from: Vec3, to: Vec3) => Math.atan2(from[0] - to[0], from[2] - to[2])

export const mobEye = ({ position: [x, y, z], body }: Mob): Vec3 => [x, y + Math.max(.4, body.height * .8), z]
export const mobMiddle = ({ position: [x, y, z], body }: Mob): Vec3 => [x, y + body.height * .55, z]
/** The chest of a character that stands at a place. */
export const chestAt = ([x, y, z]: Vec3): Vec3 => [x, y + 1.1, z]

/** Distance from the character at `position` to the edge of the body of `mob`. */
export function gapTo(position: Vec3, mob: Mob) {
  const flat = Math.max(0, horizontal(position, mob.position) - mob.body.radius)
  const chest = position[1] + 1
  const rise = chest - Math.min(mob.position[1] + mob.body.height, Math.max(mob.position[1], chest))
  return Math.hypot(flat, rise)
}
