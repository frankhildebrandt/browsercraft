import type { AbilityId } from '../src/game/combat/abilities'
import type { MobKind } from '../src/game/combat/bestiary'
import { classInfo } from '../src/game/combat/classes'
import type { ClassDefinition, ClassId } from '../src/game/combat/classes'
import type { Fighter } from '../src/game/combat/fighter'
import { EYE } from '../src/game/player'
import type { Pose } from '../src/game/player'
import type { PlayerCharacter } from '../src/game/player-character'
import type { ServerMessage } from '../src/multiplayer/protocol'
import type { Vec3 } from '../src/world/grid'

/** A room member as the mobs and the combat rules see it. */
export interface MobFoe {
  readonly id: string
  readonly pose: Pose
  /** A survival character, which has a class and gains experience; free builders stand outside every fight. */
  readonly survival: boolean
  /** A survival character on foot, which can fight and be attacked. */
  readonly fights: boolean
  /** Busy in a menu; mobs do not pick a fight with it. */
  readonly away: boolean
  readonly character: PlayerCharacter
  send(message: ServerMessage): void
  /** Take `points` of the character's 100 health points; the room returns a defeated character to the start. */
  hurt(points: number): void
  /** Give `points` of health back. */
  heal(points: number): void
  /** Class, level, experience or backpack changed and must be saved and confirmed to the player. */
  changed(): void
  readonly purse: { credit(amount: number): boolean }
  /** Count a defeated mob towards the player's hunts. */
  slain(kind: MobKind): void
}

export interface PlayerCast { ability: AbilityId; until: number; total: number; mob?: number; ally?: string; origin: Vec3; auto?: true }

/** The combat side of a room member. */
export interface Champion {
  foe: MobFoe
  readonly fighter: Fighter
  classId: ClassId
  level: number
  resource: number
  target?: number
  attacking: boolean
  gcdUntil: number
  swingAt: number
  cast?: PlayerCast
  /** When the character last dealt or took a blow. */
  lastBlow: number
  /** Returned to the start during this step; nothing more may happen to it until the next. */
  downed: boolean
  /** A key press that came during a cast or the global cooldown and is carried out as soon as possible. */
  queued?: { slot: number; mob?: number; ally?: string; until: number }
  /** What the client was last told: the part that must arrive at once, the whole state and when. */
  sentKey?: string
  sentState?: string
  sentAt: number
}

export const classOf = ({ classId }: Champion): ClassDefinition => classInfo(classId)
export const resourceOf = (champion: Champion) => classOf(champion).resource
/** Health in points of the class; the character itself counts to 100. */
export const healthOf = ({ foe, fighter }: Champion) => foe.character.offshore.health / 100 * fighter.stats.maxHealth
/** Whether the character can act and be attacked right now. */
export const canFight = ({ foe, downed }: Champion) => foe.fights && !downed && foe.character.offshore.health > 0
export const championEye = ({ foe: { pose: { position: [x, y, z] } } }: Champion): Vec3 => [x, y + EYE, z]
