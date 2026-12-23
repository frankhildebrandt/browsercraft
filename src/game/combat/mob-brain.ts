import { ability } from './abilities'
import type { AbilityDefinition, AbilityId } from './abilities'
import type { MobMove, MobSpecies } from './bestiary'

/** What a mob knows about its fight when it decides what to do next; times are seconds. */
export interface MobSituation {
  readonly now: number
  /** When the fight and the current phase began. */
  readonly fightStart: number
  readonly phaseStart: number
  /** When each special was last used in this fight. */
  readonly lastUse: ReadonlyMap<AbilityId, number>
  /** Distance to the edge of the target's body. */
  readonly distance: number
  /** Own health as a share of full health. */
  readonly health: number
}

/**
 * The stage of the fight a mob with `health` share is in: -1 before the first phase, else the index of the last
 * phase whose threshold its health has reached. Phases never go back, so healing does not undo them.
 */
export function phaseAt({ phases }: MobSpecies, health: number, current: number) {
  let phase = current
  phases?.forEach(({ below }, index) => { if (index > phase && health <= below) phase = index })
  return phase
}

/** The specials a mob uses in `phase`: those of the phase, or the species' own before the first phase. */
export function movesIn({ moves, phases }: MobSpecies, phase: number): readonly MobMove[] {
  return phase >= 0 ? phases?.[phase]?.moves ?? moves : moves
}

/** The first special in `moves` the mob may use now; undefined leaves it to its basic attack. */
export function pickMove(moves: readonly MobMove[], phase: number, situation: MobSituation): MobMove | undefined {
  const { now, fightStart, phaseStart, lastUse, distance, health } = situation
  const since = phase >= 0 ? phaseStart : fightStart
  return moves.find(move => {
    const { range, aim, cooldown, radius }: AbilityDefinition = ability(move.ability)
    const used = lastUse.get(move.ability)
    if (used === undefined ? now - since < (move.first ?? 0) : now - used < (move.every ?? cooldown)) return false
    if (move.below !== undefined && health > move.below) return false
    if (move.beyond !== undefined && distance < move.beyond) return false
    if (move.within !== undefined && distance > move.within) return false
    // An area around the mob itself is only worth it while the target stands inside.
    return distance <= (aim === 'self' ? radius ?? Infinity : range)
  })
}

/** Whether a mob holds on to casting ability `id`: nothing stops a boss that winds up a blow on the ground, only its calls and bolts. */
export const holdsCast = ({ unshakable }: MobSpecies, id: AbilityId) => Boolean(unshakable && (ability(id) as AbilityDefinition).radius)

/** Blocks at which a hostile mob of `mobLevel` notices a character of `playerLevel`: weaker characters are seen from farther away. */
export function noticeRange(sight: number, mobLevel: number, playerLevel: number) {
  return sight * Math.min(1.5, Math.max(.4, 1 + .1 * (mobLevel - playerLevel)))
}
