import { aura, auras } from './abilities'
import type { AbilityId, AuraId, Mend, Strike } from './abilities'
import { mitigate } from './damage'
import type { CombatStats } from './fighter-stats'

/** A mob by its id or a player by theirs. */
export type FighterRef = number | string

/** An aura on a fighter with the strength of whoever applied it, so later ticks do not depend on the caster. */
export interface ActiveAura {
  readonly id: AuraId
  until: number
  nextTick: number
  /** Attack power of the caster when the aura was applied. */
  power: number
  /** Level of the caster, for the armour of the bearer. */
  level: number
  source: FighterRef
}

/** A random number in [0, 1). */
export type Roll = () => number

const CRIT_FACTOR = 1.5
const SPREAD = .2
const BASE_MISS = .04
const MISS_PER_LEVEL = .03
const MAX_MISS = .4

/** The auras and cooldowns of a fighter in a fight, shared by players and mobs. */
export class Fighter {
  readonly auras: ActiveAura[] = []
  /** Time at which each ability is ready again. */
  private readonly ready = new Map<AbilityId, number>()

  constructor(public stats: CombatStats) {}

  /** Product of one kind of factor over all auras, e.g. the damage the fighter deals. */
  factor(key: 'dealt' | 'taken' | 'haste') {
    let product = 1
    for (const { id } of this.auras) product *= aura(id)[key] ?? 1
    return product
  }

  /** Share of its walking speed the fighter still has; a root or a stun leaves none. */
  get pace() {
    let pace = 1
    for (const { id } of this.auras) {
      const { pace: slowed, stun } = aura(id)
      pace = Math.min(pace, stun ? 0 : slowed ?? 1)
    }
    return pace
  }

  get stunned() { return this.auras.some(({ id }) => aura(id).stun) }

  has(id: AuraId) { return this.auras.some(active => active.id === id) }

  /** The aura that makes the next use of `ability` free and instant, if the fighter bears one. */
  boon(ability: AbilityId) { return this.auras.find(({ id }) => aura(id).empowers === ability)?.id }

  /** Use up aura `id`. */
  lose(id: AuraId) {
    const index = this.auras.findIndex(active => active.id === id)
    if (index >= 0) this.auras.splice(index, 1)
  }

  /** Apply aura `id` at time `now`, or refresh it when the fighter already bears it. */
  gain(id: AuraId, now: number, power: number, level: number, source: FighterRef) {
    const { duration, tick } = auras[id] as (typeof auras)[AuraId] & { tick?: { every: number } }
    const active = this.auras.find(candidate => candidate.id === id)
    if (active) Object.assign(active, { until: now + duration, power, level, source })
    else this.auras.push({ id, until: now + duration, nextTick: now + (tick?.every ?? Infinity), power, level, source })
  }

  /** Remove the auras that ran out by `now`. */
  expire(now: number) {
    for (let index = this.auras.length - 1; index >= 0; index--) if (this.auras[index].until <= now) this.auras.splice(index, 1)
  }

  /** Remove harmful auras, e.g. when a mob gives up a fight; all auras with `all`. */
  cleanse(all = false) {
    for (let index = this.auras.length - 1; index >= 0; index--) {
      if (all || aura(this.auras[index].id).harmful) this.auras.splice(index, 1)
    }
  }

  /** The auras whose periodic effect is due at `now`, each returned once per due tick. */
  dueTicks(now: number): ActiveAura[] {
    const due: ActiveAura[] = []
    for (const active of this.auras) {
      const every = aura(active.id).tick?.every
      if (every === undefined) continue
      while (active.nextTick <= now && active.nextTick <= active.until) {
        due.push(active)
        active.nextTick += every
      }
    }
    return due
  }

  isReady(ability: AbilityId, now: number) { return (this.ready.get(ability) ?? 0) <= now }
  /** Seconds until `ability` is ready again. */
  cooldownLeft(ability: AbilityId, now: number) { return Math.max(0, (this.ready.get(ability) ?? 0) - now) }
  startCooldown(ability: AbilityId, now: number, seconds: number) { this.ready.set(ability, now + seconds) }
  resetCooldowns() { this.ready.clear() }
}

/** Whether an attack from a fighter of `attackerLevel` connects with one of `defenderLevel`: higher targets are harder to hit. */
export function connects(attackerLevel: number, defenderLevel: number, roll: Roll) {
  const miss = Math.min(MAX_MISS, Math.max(0, BASE_MISS + MISS_PER_LEVEL * (defenderLevel - attackerLevel)))
  return roll() >= miss
}

/**
 * Damage of one `strike` with attack `power` from `attacker` on `defender`: a random spread, a possible critical hit,
 * the factors of both fighters' auras and the armour or resistance of the defender. A hit always does at least 1.
 */
export function strikeDamage(strike: Strike, power: number, attacker: Fighter, defender: Fighter, roll: Roll) {
  const critical = roll() < attacker.stats.crit
  const raw = (strike.base + strike.scale * power) * (1 - SPREAD / 2 + SPREAD * roll()) * (critical ? CRIT_FACTOR : 1)
  const amount = mitigate(raw * attacker.factor('dealt'), strike.type, defender.stats, attacker.stats.level) * defender.factor('taken')
  return { amount: Math.max(1, Math.round(amount)), critical }
}

/** Damage of one tick of a periodic `strike`: no spread and no critical hits, with the strength the aura was applied with. */
export function tickDamage(strike: Strike, { power, level }: ActiveAura, defender: Fighter) {
  const amount = mitigate(strike.base + strike.scale * power, strike.type, defender.stats, level) * defender.factor('taken')
  return Math.max(1, Math.round(amount))
}

/** Health restored by one cast or tick of `mend` with spell `power`. */
export function mendAmount(mend: Mend, power: number) {
  return Math.max(1, Math.round(mend.base + mend.scale * power))
}
