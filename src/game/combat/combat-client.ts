import { GLOBAL_COOLDOWN, RANGE_SLACK, ability, aura } from './abilities'
import type { AbilityDefinition, AbilityId, AuraId } from './abilities'
import { mobRanks, mobStats, species } from './bestiary'
import type { MobKind, MobSpecies, MobTemper } from './bestiary'
import { classAbilities, classInfo } from './classes'
import type { ClassDefinition, ClassId } from './classes'
import type { CombatEvent, CombatState } from './combat-wire'
import type { FighterRef } from './fighter'
import { holdsCast } from './mob-brain'
import type { MobFigure } from './mob-roster'
import { MAX_LEVEL, xpToNext } from './progress'

/** One button of the ability bar as the HUD draws it. */
export interface AbilityButton {
  readonly slot: number
  readonly id: AbilityId
  readonly definition: AbilityDefinition
  /** Level that unlocks the ability. */
  readonly level: number
  readonly learnt: boolean
  /** Seconds until it can be used again, and the full length of that wait for the sweep over the button. */
  readonly wait: number
  readonly span: number
  readonly affordable: boolean
  /** The target is close enough; true without a target and for abilities that need none. */
  readonly inRange: boolean
  /** A stroke of luck makes it free, instant and ready at once. */
  readonly empowered: boolean
  /** It would break off what the target is casting right now. */
  readonly timely: boolean
  /** The repeating basic attack is switched on. */
  readonly active: boolean
  /** It was pressed early and follows on its own. */
  readonly queued: boolean
}

/** A cast that is under way, with the seconds it still takes. */
export interface CastView { readonly ability: AbilityId; readonly left: number; readonly total: number }

/** The combat side of the player's character at one moment, with every timer counted down to that moment. */
export interface CombatView {
  readonly classId: ClassId
  readonly level: number
  readonly xp: number
  /** Experience the next level needs; 0 at the highest level. */
  readonly xpNeeded: number
  readonly maxHealth: number
  readonly resource?: { readonly name: string; readonly color: string; readonly value: number; readonly max: number }
  readonly target: number | null
  readonly attacking: boolean
  readonly fighting: boolean
  readonly cast?: CastView
  readonly auras: readonly AuraView[]
  readonly buttons: readonly AbilityButton[]
}

/** How dangerous a mob is for a character, from its level alone. */
export type Threat = 'trivial' | 'easy' | 'even' | 'hard' | 'deadly'

/** What the HUD shows of the selected mob. */
export interface TargetView {
  readonly id: number
  readonly kind: MobKind
  readonly name: string
  readonly level: number
  /** 'Elite', 'Boss' or nothing. */
  readonly rank: string
  readonly temper: MobTemper
  readonly threat: Threat
  /** Share of its full health and the points behind it. */
  readonly share: number
  readonly health: number
  readonly maxHealth: number
  readonly cast?: CastView & {
    /** Nothing can break it off. */
    readonly firm: boolean
  }
  /** Lasting effects on the mob, in the order they were applied. */
  readonly auras: readonly AuraView[]
  /** Whom the mob attacks, as far as the client has heard. */
  readonly foe?: FighterRef
}

/** A lasting effect with the seconds it still holds. */
export interface AuraView { readonly id: AuraId; readonly left: number }

/** How a mob of `level` compares to a character of `playerLevel`. */
export function threatOf(level: number, playerLevel: number): Threat {
  const gap = level - playerLevel
  return gap >= 4 ? 'deadly' : gap >= 2 ? 'hard' : gap >= -1 ? 'even' : gap >= -4 ? 'easy' : 'trivial'
}

interface RunningCast { readonly ability: AbilityId; readonly start: number; readonly until: number }

/**
 * What a client knows about the fights of its player: the state the server last reported and the casts it announced
 * around the player. The server sends a timer once; the client counts it down from the moment it arrived.
 */
export class CombatClient {
  private state?: CombatState
  private at = 0
  private readonly casts = new Map<FighterRef, RunningCast>()
  /** When each aura on a mob runs out. */
  /** Whom each mob attacks. */
  private readonly foes = new Map<FighterRef, FighterRef>()
  private readonly curses = new Map<FighterRef, Map<AuraId, number>>()

  /** Take over the state the server reported at `now`, in seconds. */
  receive(state: CombatState, now: number) {
    this.state = state
    this.at = now
  }

  /** Remember the casts and effects that begin and forget those that end, for the frame of the target. */
  observe(event: CombatEvent, now: number) {
    if (event[0] === 'cast') this.casts.set(event[1], { ability: event[2], start: now, until: now + event[3] })
    else if (event[0] === 'aura') this.curse(event[1], event[2], now)
    else if (event[0] === 'stop' || event[0] === 'die' || event[0] === 'evade') this.casts.delete(event[1])
    this.chase(event)
    if (event[0] === 'die' || event[0] === 'evade') {
      this.curses.delete(event[1])
      this.foes.delete(event[1])
    }
  }

  /** Remember whom a mob attacks; whoever arrives in the middle of a fight learns it from the first blow. */
  private chase([kind, mob, foe]: CombatEvent) {
    if (typeof mob !== 'number' || typeof foe !== 'string') return
    if (kind === 'turn' || kind === 'hit' && !this.foes.has(mob)) this.foes.set(mob, foe)
  }

  /** Whether mob `id` attacks `fighter`, as far as the client has heard. */
  attacks(id: number, fighter: FighterRef) { return this.foes.get(id) === fighter }

  private curse(bearer: FighterRef, id: AuraId, now: number) {
    let borne = this.curses.get(bearer)
    if (!borne) this.curses.set(bearer, borne = new Map())
    borne.set(id, now + aura(id).duration)
  }

  private aurasOf(bearer: FighterRef, now: number): AuraView[] {
    const borne = this.curses.get(bearer)
    if (!borne) return []
    for (const [id, until] of borne) if (until <= now) borne.delete(id)
    return [...borne].map(([id, until]) => ({ id, left: until - now }))
  }

  clear() {
    this.state = undefined
    this.casts.clear()
    this.foes.clear()
    this.curses.clear()
  }

  /** Whether the server has reported the character's combat state yet. */
  get known() { return this.state !== undefined }
  get classId(): ClassId { return this.state?.class ?? 'wanderer' }
  get level() { return this.state?.level ?? 1 }
  get target() { return this.state?.target ?? null }
  get attacking() { return this.state?.attacking ?? false }
  get fighting() { return this.state?.fighting ?? false }
  /** Share of its walking speed the character has left. */
  get pace() { return this.state?.pace ?? 1 }

  /** The cast `fighter` is winding up at `now`, if any. */
  castOf(fighter: FighterRef, now: number): CastView | undefined {
    const cast = this.casts.get(fighter)
    if (!cast) return
    if (now >= cast.until) {
      this.casts.delete(fighter)
      return
    }
    return { ability: cast.ability, left: cast.until - now, total: cast.until - cast.start }
  }

  /** The state at `now` with the target `gap` blocks away and maybe casting something `breakable`, or undefined before the server reported one. */
  view(now: number, gap = 0, breakable = false): CombatView | undefined {
    const { state } = this
    if (!state) return
    const passed = Math.max(0, now - this.at)
    const left = (seconds: number) => Math.max(0, seconds - passed)
    const classId = this.classId
    const { resource }: ClassDefinition = classInfo(classId)
    const gcd = left(state.gcd)
    const buttons = classAbilities(classId, state.level).map(({ ability: id, level, learnt }, slot): AbilityButton => {
      const definition: AbilityDefinition = ability(id)
      const empowered = state.auras.some(([borne, seconds]) => left(seconds) > 0 && aura(borne).empowers === id)
      const own = empowered ? 0 : left(state.cooldowns[slot] ?? 0)
      const blocked = definition.auto || !learnt ? 0 : Math.max(own, gcd)
      return {
        slot, id, definition, level, learnt, wait: blocked, span: own >= gcd ? Math.max(own, definition.cooldown) : GLOBAL_COOLDOWN,
        affordable: empowered || state.resource >= definition.cost, inRange: definition.aim !== 'enemy' || gap <= definition.range + RANGE_SLACK, empowered,
        timely: breakable && learnt && definition.effects.some(({ kind }) => kind === 'interrupt'), active: Boolean(definition.auto) && state.attacking,
        queued: state.queued === slot,
      }
    })
    const cast = state.cast && left(state.cast[1]) > 0 ? { ability: state.cast[0], left: left(state.cast[1]), total: state.cast[2] } : undefined
    return {
      classId, level: state.level, xp: state.xp, xpNeeded: state.level >= MAX_LEVEL ? 0 : xpToNext(state.level), maxHealth: state.maxHealth,
      ...(resource && { resource: { name: resource.name, color: resource.color, value: state.resource, max: resource.max } }),
      target: state.target, attacking: state.attacking, fighting: state.fighting, ...(cast && { cast }),
      auras: state.auras.flatMap(([id, seconds]) => left(seconds) > 0 ? [{ id, left: left(seconds) }] : []), buttons,
    }
  }

  /** What the HUD shows of the mob `figure` for a character of `playerLevel`. */
  targetView(figure: MobFigure, now: number, playerLevel = this.level): TargetView {
    const { name, rank, behaviour }: MobSpecies = species(figure.kind)
    const { maxHealth } = mobStats(figure.kind, figure.level)
    const cast = this.castOf(figure.id, now), foe = this.foes.get(figure.id)
    return {
      id: figure.id, kind: figure.kind, name, level: figure.level, rank: mobRanks[rank].name, temper: behaviour.temper,
      threat: threatOf(figure.level, playerLevel), share: figure.health, health: Math.ceil(figure.health * maxHealth), maxHealth,
      auras: this.aurasOf(figure.id, now),
      ...(foe !== undefined && { foe }),
      ...(cast && { cast: { ...cast, firm: holdsCast(species(figure.kind), cast.ability) } }),
    }
  }
}
