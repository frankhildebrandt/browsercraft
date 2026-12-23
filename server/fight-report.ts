import type { AllyCard } from '../src/game/combat/ally-wire'
import { allyHealth } from '../src/game/combat/ally-wire'
import { MOB_MOTION, mobPose } from '../src/game/combat/combat-wire'
import type { CombatEvent, CombatState } from '../src/game/combat/combat-wire'
import type { Vec3 } from '../src/world/grid'
import { AllyWatch } from './ally-watch'
import { classOf } from './champion'
import type { Champion } from './champion'
import { MobAudience } from './mob-audience'
import type { PresentMob } from './mob-audience'
import { horizontal } from './mob-body'
import type { Mob } from './mob-body'

/** Fight events reach players within this distance. */
export const EVENT_RANGE = 72
/** Seconds between two reports of slowly changing values such as the resource. */
const REPORT_STEP = .2

/** Tenths are as exact as the client needs a time. */
export const round1 = (value: number) => Math.round(value * 10) / 10

/** Tells the members of a room what they see of the mobs, the fights and each other, and no more often than something changed. */
export class FightReport {
  private readonly audience = new MobAudience()
  private readonly allies = new AllyWatch()
  private events: { at?: Vec3; only?: string; event: CombatEvent }[] = []

  constructor(private readonly inFight: (champion: Champion) => boolean) {}

  forget(id: string) {
    this.audience.forget(id)
    this.allies.forget(id)
  }

  /** Note `event` for everyone who can perceive it from `at`, or for the member `only`. */
  emit(event: CombatEvent, at?: Vec3, only?: string) {
    this.events.push({ event, at: at && [...at] as Vec3, only })
  }

  /** Send every member the mobs in its view, its companions, the events around it and its own state. */
  publish(champions: readonly Champion[], mobs: Iterable<Mob>, now: number) {
    const present: PresentMob[] = [...mobs].map(mob => ({
      card: { id: mob.id, kind: mob.kind, level: mob.level },
      pose: mobPose(mob.id, mob.position, mob.yaw, mob.state === 'dead' ? MOB_MOTION.dead : mob.motion, mob.health / mob.fighter.stats.maxHealth),
    }))
    for (const { foe } of champions) {
      const update = this.audience.update(foe.id, foe.pose.position, present)
      if (update) foe.send(update)
    }
    this.introduce(champions)
    this.tell(champions, now)
  }

  /** Tell the fighting characters how their companions are; free builders neither see them nor are seen. */
  private introduce(champions: readonly Champion[]) {
    const party = champions.filter(({ foe }) => foe.survival)
    const cards = party.map((champion): AllyCard => [champion.foe.id, champion.classId, champion.level,
      allyHealth(champion.foe.character.offshore.health), champion.foe.fights && this.inFight(champion)])
    for (const { foe } of party) {
      const allies = this.allies.update(foe.id, cards)
      if (allies) foe.send({ type: 'allies', allies })
    }
  }

  /** Send members the events they can perceive and their own state. */
  tell(champions: Iterable<Champion>, now: number) {
    const events = this.events
    this.events = []
    for (const champion of champions) {
      const { foe } = champion
      const { position } = foe.pose
      const heard = events.filter(({ at, only }) => only === undefined ? at !== undefined && horizontal(at, position) <= EVENT_RANGE : only === foe.id)
      if (heard.length) foe.send({ type: 'combat-events', events: heard.map(({ event }) => event) })
      this.report(champion, now)
    }
  }

  /**
   * Send a member its combat state when something started or ended; the client counts running timers down by itself.
   * Values that creep, such as the resource, follow a few times a second.
   */
  private report(champion: Champion, now: number) {
    const { foe, fighter, cast } = champion
    const cooldowns = classOf(champion).abilities.map(({ ability: id }) => round1(fighter.cooldownLeft(id, now)))
    const state: CombatState = {
      ...(champion.classId !== 'wanderer' && { class: champion.classId }),
      level: champion.level, xp: foe.character.combat.xp, maxHealth: fighter.stats.maxHealth, resource: Math.round(champion.resource),
      target: champion.target ?? null, attacking: champion.attacking, fighting: foe.fights && this.inFight(champion),
      gcd: round1(Math.max(0, champion.gcdUntil - now)), cooldowns,
      ...(cast && { cast: [cast.ability, round1(Math.max(0, cast.until - now)), round1(cast.total)] as const }),
      ...(champion.queued && { queued: champion.queued.slot }),
      auras: fighter.auras.map(({ id, until }) => [id, round1(until - now)] as const), pace: fighter.pace,
    }
    const tenth = (time: number) => Math.round(time * 10)
    const urgent = JSON.stringify([state.class, state.level, state.xp, state.maxHealth, state.target, state.attacking, state.fighting, state.pace, state.queued,
      cast && [cast.ability, tenth(cast.until)], fighter.auras.map(({ id, until }) => [id, tenth(until)]),
      cooldowns.map(left => left > 0 && tenth(now + left)), state.gcd > 0 && tenth(champion.gcdUntil)])
    const slow = `${urgent}${state.resource}`
    if (slow === champion.sentState || (urgent === champion.sentKey && now - champion.sentAt < REPORT_STEP)) return
    champion.sentKey = urgent
    champion.sentState = slow
    champion.sentAt = now
    foe.send({ type: 'combat', ...state })
  }
}
