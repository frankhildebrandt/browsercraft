import { wrapAngle } from 'slop3.js/animation/interpolation'
import type { Vec3 } from '../../world/grid'
import type { AbilityId, AuraId } from './abilities'
import type { MobKind } from './bestiary'
import type { ClassId } from './classes'
import type { FighterRef } from './fighter'

/** Factor on the recovery of health while a character is in a fight: wounds only close once it is over. */
export const COMBAT_RECOVERY = 0

/** Blocks within which a character can select a mob as its target. */
export const TARGET_RANGE = 60

/** Highest id a mob can have on the wire; the camps of the largest island and the helpers bosses call fit below it. */
export const MAX_MOB_ID = 0xffffff

/** What a client needs once to show a mob: its species and level. Name, look and size follow from the species. */
export interface MobCard { readonly id: number; readonly kind: MobKind; readonly level: number }

/** What a mob is doing, for its animation: standing, strolling, running, winding up an ability, lying dead or retreating. */
export const MOB_MOTION = { idle: 0, walk: 1, run: 2, cast: 3, dead: 4, evade: 5 } as const
export type MobMotion = typeof MOB_MOTION[keyof typeof MOB_MOTION]

/** Compact mob pose: position and yaw rounded to hundredths, the motion and the health in thousandths of full health. */
export type MobPose = [id: number, x: number, y: number, z: number, yaw: number, motion: MobMotion, health: number]

const hundredths = (value: number) => Math.round(value * 100) / 100

export function mobPose(id: number, [x, y, z]: Vec3, yaw: number, motion: MobMotion, healthShare: number): MobPose {
  // A living mob never shows an empty bar, however little is left.
  const health = healthShare <= 0 ? 0 : Math.max(1, Math.round(healthShare * 1000))
  return [id, hundredths(x), hundredths(y), hundredths(z), hundredths(wrapAngle(yaw)), motion, health]
}

export const sameMobPose = (a: MobPose, b: MobPose) => a.every((value, index) => value === b[index])

/** Bits of the `flags` of a hit. */
export const HIT_CRITICAL = 1
export const HIT_KILL = 2

/**
 * Something that happened in a fight near the player, for combat text, animations and sounds:
 * - `hit` and `miss`: an ability of `from` on `to`
 * - `tick`: periodic damage of an aura on `to`
 * - `mend`: healing of `to`
 * - `cast`: `from` begins an ability that takes `seconds`; an area ability names the centre of the circle it will hit
 * - `burst`: an area ability of `from` lands around `center`
 * - `stop`: the cast of `from` ended early, broken off by an ability of `by` when one is named
 * - `rouse`: a mob begins a fight with `foe`
 * - `turn`: a mob now attacks `foe`, and before that `from` if it was already fighting someone
 * - `aura`: `to` gained an effect
 * - `rush`: `from` charges at a mob
 * - `die`, `evade`, `say`: a mob died, gave up the fight and walks home, or calls something out
 * - `level`: player `who` reached a new level
 * - `reward`, `refuse` and `push`: only for the receiving player; `refuse` says why an ability could not be used,
 *   and a `push` throws the player with the given velocity
 */
export type CombatEvent =
  ['hit', from: FighterRef, to: FighterRef, ability: AbilityId, amount: number, flags: number] |
  ['miss', from: FighterRef, to: FighterRef, ability: AbilityId] |
  ['tick', to: FighterRef, aura: AuraId, amount: number] |
  ['mend', to: FighterRef, amount: number] |
  ['cast', from: FighterRef, ability: AbilityId, seconds: number, to: FighterRef | null, center: Vec3 | null] |
  ['burst', from: FighterRef, ability: AbilityId, center: Vec3] |
  ['stop', from: FighterRef, by?: FighterRef] |
  ['rouse', mob: number, foe: FighterRef] |
  ['turn', mob: number, foe: FighterRef, from: FighterRef | null] |
  ['aura', to: FighterRef, aura: AuraId] |
  ['rush', from: FighterRef, mob: number] |
  ['die', mob: number] |
  ['evade', mob: number] |
  ['say', mob: number, text: string] |
  ['reward', xp: number, taler: number, items: [item: number, count: number][]] |
  ['level', who: string, level: number] |
  ['refuse', reason: string] |
  ['push', east: number, up: number, south: number]

/** The combat side of the player's own character as the server sees it; all times are seconds left. */
export interface CombatState {
  readonly class?: ClassId
  readonly level: number
  readonly xp: number
  readonly maxHealth: number
  readonly resource: number
  /** The mob the player has selected. */
  readonly target: number | null
  /** Whether the basic attack repeats on the target. */
  readonly attacking: boolean
  /** In a fight, which stops the recovery of health. */
  readonly fighting: boolean
  readonly gcd: number
  /** Cooldown left of the ability on every button. */
  readonly cooldowns: readonly number[]
  readonly cast?: readonly [ability: AbilityId, left: number, total: number]
  /** The button whose ability follows as soon as the current one lets it. */
  readonly queued?: number
  readonly auras: readonly (readonly [id: AuraId, left: number])[]
  /** Share of the walking speed the character has left under slows, roots and stuns. */
  readonly pace: number
}
