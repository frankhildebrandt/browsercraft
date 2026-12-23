import { GLOBAL_COOLDOWN, RANGE_SLACK, ability, aura } from '../src/game/combat/abilities'
import type { AbilityDefinition, AbilityId, AuraDefinition, AuraId } from '../src/game/combat/abilities'
import { isMobKind, mobXp } from '../src/game/combat/bestiary'
import type { MobKind } from '../src/game/combat/bestiary'
import { classInfo, classStats, isClassId } from '../src/game/combat/classes'
import type { ClassId } from '../src/game/combat/classes'
import { HIT_CRITICAL, HIT_KILL, MAX_MOB_ID, MOB_MOTION, TARGET_RANGE } from '../src/game/combat/combat-wire'
import { Fighter, connects, mendAmount, strikeDamage, tickDamage } from '../src/game/combat/fighter'
import type { Roll } from '../src/game/combat/fighter'
import { holdsCast, movesIn, noticeRange, phaseAt, pickMove } from '../src/game/combat/mob-brain'
import { MobCamps } from '../src/game/combat/mob-camps'
import { gainXp } from '../src/game/combat/progress'
import { sightClear } from '../src/game/combat/sight'
import { findStand } from '../src/game/npcs/npc-ground'
import { wanderPath } from '../src/game/npcs/npc-path'
import type { CombatCommand } from '../src/multiplayer/protocol'
import type { Vec3 } from '../src/world/grid'
import type { World } from '../src/world/world'
import { canFight, championEye, classOf, healthOf, resourceOf } from './champion'
import type { Champion, MobFoe, PlayerCast } from './champion'
import { EVENT_RANGE, FightReport, round1 } from './fight-report'
import { chestAt, gapTo, heading, horizontal, mobEye, mobMiddle } from './mob-body'
import type { Mob } from './mob-body'
import { FOOTING, MobCampsKeeper } from './mob-camps-keeper'
import type { ColumnLoader } from './mob-camps-keeper'
import { MobWalk } from './mob-walk'

const THINK_STEP = .1
/** Mobs only think with a player this close, where the room keeps the island loaded. */
const WAKE_RANGE = 48
/** Seconds a dead mob stays where it fell. */
const CORPSE_SECONDS = 6
/** Seconds after the last blow for which a character still counts as fighting. */
const FIGHT_MEMORY = 6
/** Seconds without a way to its target after which a mob gives up and walks home. */
const EVADE_AFTER = 5
/** Seconds after which a retreating mob that cannot walk home is put there. */
const EVADE_LIMIT = 14
/** Blocks a character may shift during a cast before it breaks. */
const CAST_DRIFT = .7
/** Tolerance on the range when a cast finishes on a target that moved. */
const CAST_SLACK = 1.25
/** Cosine of the largest angle between the look direction and a target of an attack. */
const FACING = Math.cos(1.4)
const IDLE_REGEN = .1
const EVADE_REGEN = .3
const FLEE_SECONDS = 4
/** Ids of mobs called by an ability, above those of every camp on the largest island. */
const SUMMON_IDS = 0xf00000
/** Most helpers one mob may have called at a time. */
const SUMMON_CAP = 6
/** Seconds a key press during a cast or the global cooldown is remembered and carried out afterwards. */
const QUEUE_WINDOW = 1.5
/** Share of its reach a melee mob keeps to its target, so it does not stand in the target's face. */
const MELEE_HOLD = .75
/** The same for bodies wider than `WIDE_BODY`, whose heads and horns reach far ahead of them. */
const WIDE_HOLD = .92
const WIDE_BODY = 1
/** Seconds within which the mobs of a pack begin to fight, and how much the time between two blows varies, so they do not strike as one. */
const PACK_SPREAD = .8
const SWING_SPREAD = .3
/** Seconds between a special ability of a mob and its next blow. */
const MOVE_PAUSE = .7
/** Seconds a mob whose spell was broken off needs before its next blow. */
const BROKEN_PAUSE = 2
/** A key pressed this many seconds before its ability is ready again is remembered too. */
const EARLY_PRESS = .5

/**
 * The mobs of one island room and the fights players have with them. Camps come from the island seed; their mobs
 * appear when a player comes near, stroll around their home, notice, chase and attack by the behaviour of their
 * species, and give up when they are led too far or cannot reach their target. Players choose a class, select a
 * target and use abilities; the room checks every range, line of sight, cost and cooldown and decides every hit.
 */
export class RoomMobs {
  private readonly camps: MobCamps
  private readonly walk: MobWalk
  private readonly keeper: MobCampsKeeper
  private readonly report = new FightReport(champion => this.inFight(champion))
  private readonly mobs = new Map<number, Mob>()
  private readonly champions = new Map<string, Champion>()
  private elapsed = 0
  private now = 0
  private nextSummon = SUMMON_IDS
  /** Mobs whose surroundings were loaded in this step; each such load may generate columns. */
  private footings = 0

  constructor(private readonly world: World, private readonly load: ColumnLoader, private readonly roll: Roll = Math.random) {
    this.camps = new MobCamps(world.terrain, world.seed, world.dock.position)
    this.walk = new MobWalk(world.read)
    this.keeper = new MobCampsKeeper(this.camps, world.read, this.walk, load, roll)
  }

  /** The species players find around (`x`, `z`), for the hunts of a resident living there. */
  wildlifeNear(x: number, z: number) { return this.camps.wildlifeNear(x, z) }

  /** Feet positions of every living mob, for keeping players from building into them. */
  get bodies(): Vec3[] {
    return [...this.mobs.values()].flatMap(mob => mob.state === 'dead' ? [] : [mob.position])
  }

  /** Positions whose columns must stay loaded: the mobs that are awake because a player is near or they fight. */
  get activeHomes(): Vec3[] {
    return [...this.mobs.values()].flatMap(mob => mob.awake ? [mob.position] : [])
  }

  /** Whether the member `id` is in a fight, which stops the recovery of its health. */
  fighting(id: string) {
    const champion = this.champions.get(id)
    return champion !== undefined && this.inFight(champion)
  }

  forget(id: string) {
    this.release(id)
    this.champions.delete(id)
    this.report.forget(id)
  }

  /** Take the member `id` out of every fight, e.g. when it returns to the start point or is moved away. */
  release(id: string) {
    for (const mob of this.mobs.values()) mob.threat.drop(id)
    const champion = this.champions.get(id)
    if (!champion) return
    champion.fighter.cleanse(true)
    champion.cast = champion.target = champion.queued = undefined
    champion.attacking = false
    champion.lastBlow = -Infinity
    champion.downed = true
    champion.resource = resourceOf(champion)?.start ?? 0
  }

  /**
   * Put a mob of species `kind` at `level` near `at`, as abilities, tests and the scene workshop do. Returns its id,
   * or undefined without a stand nearby. It does not come back after its death and leaves with its `owner`.
   */
  summon(kind: MobKind, level: number, at: Vec3, owner?: number): number | undefined {
    this.load(at[0] - FOOTING, at[2] - FOOTING, at[0] + FOOTING, at[2] + FOOTING)
    const home = findStand(this.world.read, at, 4, 4)
    if (!home) return
    let id = this.nextSummon
    for (let tries = 0; this.mobs.has(id) && tries <= MAX_MOB_ID - SUMMON_IDS; tries++) id = id >= MAX_MOB_ID ? SUMMON_IDS : id + 1
    if (this.mobs.has(id)) return
    this.nextSummon = id >= MAX_MOB_ID ? SUMMON_IDS : id + 1
    this.mobs.set(id, this.keeper.create(id, kind, level, home, this.now, true, owner))
    return id
  }

  /** The mob `id` as tests and tools inspect it. */
  inspect(id: number) {
    const mob = this.mobs.get(id)
    return mob && { kind: mob.kind, level: mob.level, state: mob.state, health: mob.health, maxHealth: mob.fighter.stats.maxHealth,
      position: mob.position, target: mob.target, phase: mob.phase, casting: mob.cast?.ability, auras: mob.fighter.auras.map(({ id }) => id) }
  }

  /** Ids of the mobs in the room. */
  get present() { return [...this.mobs.keys()] }

  /** Leave the living mob `id` with a share of its full health, as tests and the scene workshop do to reach a later stage of a fight. */
  wound(id: number, share: number) {
    const mob = this.mobs.get(id)
    if (mob && mob.state !== 'dead') mob.health = Math.max(1, mob.fighter.stats.maxHealth * Math.min(1, share))
  }

  /** Add experience to a member's character, e.g. for a finished hunt. */
  grantXp(foe: MobFoe, amount: number) {
    if (foe.survival) this.gainXp(this.champion(foe), amount)
  }

  /** Advance mobs and fights by `dt` seconds and send every member what changed in its view. */
  step(dt: number, foes: readonly MobFoe[]) {
    for (const foe of foes) this.champion(foe)
    this.elapsed += dt
    if (this.elapsed < THINK_STEP) return
    const step = this.elapsed
    this.elapsed = 0
    this.now += step
    const champions = foes.map(foe => this.champions.get(foe.id)!)
    for (const champion of champions) champion.downed = false
    this.keeper.populate(this.mobs, foes, this.now)
    this.footings = 0
    for (const mob of [...this.mobs.values()]) {
      mob.awake = mob.state === 'fight' || mob.state === 'flee' || foes.some(foe => horizontal(foe.pose.position, mob.position) <= WAKE_RANGE)
      if (mob.awake) this.think(mob, step)
    }
    this.walk.separate(this.mobs.values())
    for (const champion of champions) this.act(champion, step)
    this.report.publish(champions, this.mobs.values(), this.now)
  }

  /** Carry out a combat command of a member. */
  command(foe: MobFoe, command: CombatCommand) {
    const champion = this.champion(foe)
    if (command.type === 'combat-class') return this.chooseClass(champion, command.class)
    if (!foe.fights) return
    if (command.type === 'combat-target') {
      const mob = command.mob === null ? undefined : this.mobs.get(command.mob)
      const valid = mob && mob.state !== 'dead' && horizontal(mob.position, foe.pose.position) <= TARGET_RANGE
      if (champion.target !== (valid ? mob.id : undefined)) {
        champion.queued = undefined
        if (champion.cast?.mob !== undefined) this.stopCast(champion)
      }
      champion.target = valid ? mob.id : undefined
      champion.attacking = Boolean(valid && (command.attack ?? champion.attacking))
      return
    }
    this.use(champion, command.slot, command.mob, command.ally)
    // A pressed key is answered at once instead of with the next step.
    this.report.tell(this.champions.values(), this.now)
  }

  // Members

  private champion(foe: MobFoe): Champion {
    let champion = this.champions.get(foe.id)
    const { class: chosen, level } = foe.character.combat
    const classId: ClassId = isClassId(chosen) ? chosen : 'wanderer'
    if (!champion) {
      champion = { foe, fighter: new Fighter(classStats(classId, level)), classId, level, resource: 0, attacking: false,
        gcdUntil: 0, swingAt: 0, lastBlow: -Infinity, downed: false, sentAt: -Infinity }
      champion.resource = resourceOf(champion)?.start ?? 0
      this.champions.set(foe.id, champion)
    }
    champion.foe = foe
    if (champion.classId !== classId || champion.level !== level) {
      const changedClass = champion.classId !== classId
      champion.classId = classId
      champion.level = level
      champion.fighter.stats = classStats(classId, level)
      if (changedClass) {
        champion.fighter.resetCooldowns()
        champion.resource = resourceOf(champion)?.start ?? 0
      }
    }
    return champion
  }

  private notice({ foe }: Champion, message: string) { foe.send({ type: 'notice', message }) }
  /** Tell the member why an ability cannot be used. */
  private refuse({ foe }: Champion, reason: string) { this.report.emit(['refuse', reason], undefined, foe.id) }
  private inFight(champion: Champion) {
    if (this.now - champion.lastBlow < FIGHT_MEMORY) return true
    for (const mob of this.mobs.values()) if (mob.state !== 'dead' && mob.threat.has(champion.foe.id)) return true
    return false
  }

  private chooseClass(champion: Champion, classId: ClassId) {
    const { foe } = champion
    if (!foe.survival) return this.notice(champion, 'Eine Klasse wählst du im Survival-Modus.')
    if (this.inFight(champion)) return this.notice(champion, 'Im Kampf kannst du die Klasse nicht wechseln.')
    if (foe.character.combat.class === classId) return
    foe.character.combat = { ...foe.character.combat, class: classId }
    this.stopCast(champion)
    this.champion(foe)
    foe.changed()
    this.notice(champion, `Du bist jetzt ${classInfo(classId).name}.`)
  }

  private gainXp(champion: Champion, amount: number) {
    const { foe } = champion
    const before = foe.character.combat
    const after = gainXp(before, amount)
    foe.character.combat = after
    if (after.level > before.level) {
      this.champion(foe)
      foe.heal(100)
      this.report.emit(['level', foe.id, after.level], foe.pose.position)
    }
    foe.changed()
  }

  // Mobs: thinking

  private think(mob: Mob, step: number) {
    const { species: { behaviour }, fighter } = mob
    const max = fighter.stats.maxHealth
    if (mob.state === 'dead') {
      if (this.now - mob.since >= CORPSE_SECONDS) this.mobs.delete(mob.id)
      return
    }
    if (this.now >= mob.loadAt && this.footings < 2) {
      const [x, , z] = mob.position
      this.footings++
      mob.loadAt = this.now + 1
      this.load(x - FOOTING, z - FOOTING, x + FOOTING, z + FOOTING)
    }
    if (this.tickMob(mob)) return
    fighter.expire(this.now)
    mob.motion = MOB_MOTION.idle
    if (fighter.stunned) {
      if (mob.cast) this.interrupt(mob)
      return
    }
    if (mob.state === 'idle') {
      mob.health = Math.min(max, mob.health + max * IDLE_REGEN * step)
      if (behaviour.temper === 'hostile' && this.now >= mob.lookAt) {
        mob.lookAt = this.now + .3
        const seen = this.lookout(mob)
        if (seen) return this.engage(mob, seen.foe.id)
      }
      return this.roam(mob, step)
    }
    if (mob.state === 'evade') return this.retreat(mob, step)
    for (const id of mob.threat.ids) {
      const champion = this.champions.get(id)
      if (!champion || !canFight(champion) || horizontal(champion.foe.pose.position, mob.position) > WAKE_RANGE + 12) mob.threat.drop(id)
    }
    this.turn(mob, mob.threat.target(mob.target, this.now))
    const target = mob.target === undefined ? undefined : this.champions.get(mob.target)
    if (!target || horizontal(mob.position, mob.home) > behaviour.leash) return this.evade(mob)
    if (mob.state === 'flee') {
      if (this.now >= mob.since) {
        if (behaviour.temper === 'passive') return this.evade(mob)
        mob.state = 'fight'
      } else return this.runFrom(mob, target.foe.pose.position, step)
    }
    this.fight(mob, target, step)
  }

  /** Let a mob attack `foe` from now on, and tell everyone near when that is somebody new. */
  private turn(mob: Mob, foe?: string) {
    if (foe !== undefined && foe !== mob.target) this.report.emit(['turn', mob.id, foe, mob.target ?? null], mob.position)
    mob.target = foe
  }

  /** The nearest character a hostile mob notices: close enough for its level, on a similar height and in plain sight. */
  private lookout(mob: Mob): Champion | undefined {
    let nearest: Champion | undefined, least = Infinity
    for (const champion of this.champions.values()) {
      const { foe } = champion
      if (!canFight(champion) || foe.away) continue
      const distance = horizontal(foe.pose.position, mob.position)
      const sight = noticeRange(mob.species.behaviour.sight, mob.level, champion.level)
      if (distance > sight || distance >= least || Math.abs(foe.pose.position[1] - mob.position[1]) > 6) continue
      if (!this.sees(mobEye(mob), chestAt(foe.pose.position))) continue
      nearest = champion
      least = distance
    }
    return nearest
  }

  /** Whether nothing solid lies between `from` and `to`. */
  private sees(from: Vec3, to: Vec3) { return sightClear(this.world.read, from, to) }

  private engage(mob: Mob, foe: string, rallied = false) {
    if (mob.state === 'dead' || mob.state === 'evade') return
    mob.threat.add(foe, 1)
    if (mob.state !== 'idle') return
    const start = this.now + (this.roll() - .5) * PACK_SPREAD
    Object.assign(mob, { state: 'fight', fightStart: start, phaseStart: start, phase: -1, swingAt: start + .5, fled: false, stuck: 0,
      path: undefined })
    mob.uses.clear()
    this.report.emit(['rouse', mob.id, foe], mob.position)
    const { rally } = mob.species.behaviour
    if (rallied || !rally) return
    for (const other of this.mobs.values()) {
      if (other !== mob && other.state === 'idle' && other.species.family === mob.species.family &&
        other.species.behaviour.temper !== 'passive' && horizontal(other.position, mob.position) <= rally) this.engage(other, foe, true)
    }
  }

  /** Give up the fight: forget every attacker, shake off all effects and walk home, immune and recovering. */
  private evade(mob: Mob) {
    this.dismiss(mob)
    if (mob.summoned) {
      this.mobs.delete(mob.id)
      return
    }
    if (mob.cast) this.interrupt(mob)
    mob.threat.clear()
    mob.fighter.cleanse(true)
    Object.assign(mob, { state: 'evade', target: undefined, since: this.now, path: undefined, phase: -1, stuck: 0 })
    this.report.emit(['evade', mob.id], mob.position)
  }

  /** Send away the helpers `mob` has called. */
  private dismiss(mob: Mob) {
    for (const helper of this.mobs.values()) if (helper.owner === mob.id && helper.state !== 'dead') this.mobs.delete(helper.id)
  }

  private retreat(mob: Mob, step: number) {
    const max = mob.fighter.stats.maxHealth
    mob.health = Math.min(max, mob.health + max * EVADE_REGEN * step)
    mob.motion = MOB_MOTION.evade
    const home = horizontal(mob.position, mob.home) < .6
    if (!home && this.now - mob.since > EVADE_LIMIT) mob.position = [...mob.home]
    else if (!home) return void this.walk.advance(mob, mob.home, mob.species.speed * 1.4, step, this.now)
    mob.state = 'idle'
    mob.health = max
    mob.roamAt = this.now + 3 + this.roll() * 6
  }

  private roam(mob: Mob, step: number) {
    const { roam } = mob.species.behaviour
    if (mob.path?.length) {
      mob.motion = MOB_MOTION.walk
      return void this.walk.follow(mob, mob.species.speed * .4 * mob.fighter.pace * step)
    }
    if (!roam || this.now < mob.roamAt) return
    mob.roamAt = this.now + 5 + this.roll() * 10
    const from = findStand(this.world.read, mob.position, 1, 1)
    mob.path = from && wanderPath(this.world.read, from, { center: mob.home, radius: roam }, this.roll(), 2)
  }

  private runFrom(mob: Mob, danger: Vec3, step: number) {
    const [x, y, z] = mob.position
    const away = horizontal(mob.position, danger) || 1
    const goal: Vec3 = [x + (x - danger[0]) / away * 6, y, z + (z - danger[2]) / away * 6]
    mob.motion = MOB_MOTION.run
    this.walk.advance(mob, goal, mob.species.speed * 1.1 * mob.fighter.pace, step, this.now)
  }

  private fight(mob: Mob, target: Champion, step: number) {
    const { species: kind, fighter } = mob
    const { behaviour } = kind
    const max = fighter.stats.maxHealth, health = mob.health / max
    const position = target.foe.pose.position
    const phase = phaseAt(kind, health, mob.phase)
    if (phase !== mob.phase) {
      mob.phase = phase
      mob.phaseStart = this.now
      const { say, aura: gained } = kind.phases![phase]
      if (say) this.report.emit(['say', mob.id, say], mob.position)
      if (gained) this.embolden(mob, gained)
    }
    if (kind.berserk && this.now - mob.fightStart > kind.berserk && !fighter.has('berserk')) {
      this.embolden(mob, 'berserk')
      this.report.emit(['say', mob.id, `${kind.name} ist entfesselt!`], mob.position)
    }
    if (mob.cast) {
      mob.motion = MOB_MOTION.cast
      if (!mob.cast.center) mob.yaw = heading(mob.position, position)
      if (this.now >= mob.cast.until) {
        const { ability: id, target: aimed, center } = mob.cast
        mob.cast = undefined
        this.resolveMob(mob, id, aimed, center)
      }
      return
    }
    if (behaviour.fleeBelow && !mob.fled && health < behaviour.fleeBelow) {
      mob.fled = true
      mob.state = 'flee'
      mob.since = this.now + FLEE_SECONDS
      return
    }
    const distance = gapTo(position, mob)
    const visible = this.sees(mobEye(mob), chestAt(position))
    mob.yaw = heading(mob.position, position)
    const move = pickMove(movesIn(kind, mob.phase), mob.phase, { now: this.now, fightStart: mob.fightStart, phaseStart: mob.phaseStart,
      lastUse: mob.uses, distance, health })
    if (move && visible) {
      const aimed = move.pick === 'random' ? this.randomFoe(mob) ?? target : target
      mob.stuck = 0
      mob.swingAt = Math.max(mob.swingAt, this.now + MOVE_PAUSE)
      return this.begin(mob, move.ability, aimed)
    }
    const attack: AbilityDefinition = ability(kind.attack)
    const inReach = distance <= attack.range && visible
    if (inReach) {
      mob.stuck = 0
      if (this.now >= mob.swingAt) {
        mob.swingAt = this.now + Math.max(attack.cooldown, .8) * (1 + (this.roll() - .5) * SWING_SPREAD) / fighter.factor('haste')
        return this.begin(mob, kind.attack, target)
      }
    }
    // Close in: melee mobs up to their target, ranged ones to the distance they like to keep.
    const hold = behaviour.keep !== undefined ? Math.min(behaviour.keep, attack.range * .8) : attack.range * (mob.body.radius > WIDE_BODY ? WIDE_HOLD : MELEE_HOLD)
    if (distance > hold || !visible) {
      mob.motion = MOB_MOTION.run
      const moved = this.walk.advance(mob, position, kind.speed * fighter.pace, step, this.now)
      if (!moved && !inReach && fighter.pace > 0) mob.stuck += step
      else if (moved) mob.stuck = Math.max(0, mob.stuck - step * .5)
      if (mob.stuck > EVADE_AFTER) this.evade(mob)
    }
  }

  /** Let a mob gain an effect of its own that everyone near sees on it. */
  private embolden(mob: Mob, id: AuraId, power = 0) {
    mob.fighter.gain(id, this.now, power, mob.level, mob.id)
    this.report.emit(['aura', mob.id, id], mob.position)
  }

  private randomFoe(mob: Mob) {
    const foes = mob.threat.ids.flatMap(id => this.champions.get(id) ?? []).filter(champion => canFight(champion))
    return foes[Math.floor(this.roll() * foes.length)]
  }

  private begin(mob: Mob, id: AbilityId, target: Champion) {
    const definition: AbilityDefinition = ability(id)
    mob.uses.set(id, this.now)
    const center: Vec3 | null = !definition.radius ? null : definition.center === 'self' ? [...mob.position] : [...target.foe.pose.position]
    if (definition.aim !== 'self') mob.yaw = heading(mob.position, target.foe.pose.position)
    if (definition.cast <= 0) return this.resolveMob(mob, id, target.foe.id, center)
    const seconds = definition.cast / mob.fighter.factor('haste')
    mob.cast = { ability: id, until: this.now + seconds, total: seconds, target: target.foe.id, center }
    mob.motion = MOB_MOTION.cast
    this.report.emit(['cast', mob.id, id, round1(seconds), target.foe.id, center], mob.position)
  }

  private interrupt(mob: Mob, by?: string) {
    mob.cast = undefined
    this.report.emit(by === undefined ? ['stop', mob.id] : ['stop', mob.id, by], mob.position)
  }

  /** An ability of the member `by` breaks off what `mob` is casting, unless it holds on to it. */
  private breakCast(mob: Mob, by: string) {
    if (!mob.cast || holdsCast(mob.species, mob.cast.ability)) return
    this.interrupt(mob, by)
    mob.swingAt = Math.max(mob.swingAt, this.now + BROKEN_PAUSE)
  }

  private resolveMob(mob: Mob, id: AbilityId, aimed: string | undefined, center: Vec3 | null) {
    const definition: AbilityDefinition = ability(id)
    const power = mob.fighter.stats.power[definition.delivery]
    let victims: Champion[] = []
    if (center && definition.radius) {
      const radius = definition.radius
      victims = [...this.champions.values()].filter(champion => canFight(champion) &&
        horizontal(champion.foe.pose.position, center) <= radius && Math.abs(champion.foe.pose.position[1] - center[1]) <= 5)
    } else if (definition.aim === 'enemy') {
      const target = aimed === undefined ? undefined : this.champions.get(aimed)
      if (target && canFight(target) && gapTo(target.foe.pose.position, mob) <= definition.range * CAST_SLACK) victims = [target]
      else if (target) this.report.emit(['miss', mob.id, target.foe.id, id], mob.position)
    }
    if (center && definition.dash) this.walk.dash(mob, center)
    if (center) this.report.emit(['burst', mob.id, id, center], center)
    for (const effect of definition.effects) {
      if (effect.kind === 'damage') {
        for (const victim of victims) {
          if (victim.downed) continue
          if (!connects(mob.level, victim.level, this.roll)) {
            this.report.emit(['miss', mob.id, victim.foe.id, id], victim.foe.pose.position)
            continue
          }
          const { amount, critical } = strikeDamage(effect, power, mob.fighter, victim.fighter, this.roll)
          const flags = (critical ? HIT_CRITICAL : 0) | (amount >= healthOf(victim) ? HIT_KILL : 0)
          this.report.emit(['hit', mob.id, victim.foe.id, id, amount, flags], victim.foe.pose.position)
          this.hurt(victim, amount)
        }
      } else if (effect.kind === 'aura') {
        if (effect.self) this.embolden(mob, effect.aura, power)
        else for (const victim of victims) if (!victim.downed) this.afflict(victim, effect.aura, power, mob)
      } else if (effect.kind === 'knockback') {
        for (const victim of victims) {
          if (victim.downed) continue
          const from = center ?? mob.position, [x, , z] = victim.foe.pose.position
          const reach = Math.hypot(x - from[0], z - from[2]) || 1
          this.report.emit(['push', round1((x - from[0]) / reach * effect.force), round1(effect.force * .55), round1((z - from[2]) / reach * effect.force)],
            undefined, victim.foe.id)
        }
      } else if (effect.kind === 'summon' && isMobKind(effect.mob)) {
        let helpers = 0
        for (const other of this.mobs.values()) if (other.owner === mob.id && other.state !== 'dead') helpers++
        for (let index = 0; index < effect.count && helpers < SUMMON_CAP; index++, helpers++) {
          const angle = this.roll() * Math.PI * 2, ring = mob.body.radius + 2
          const [x, y, z] = mob.position
          const helper = this.summon(effect.mob, Math.max(1, mob.level - 2), [x + Math.cos(angle) * ring, y, z + Math.sin(angle) * ring], mob.id)
          if (helper === undefined) continue
          for (const foe of mob.threat.ids) this.engage(this.mobs.get(helper)!, foe, true)
        }
      }
    }
  }

  private afflict(victim: Champion, id: AuraId, power: number, mob: Mob) {
    victim.fighter.gain(id, this.now, power, mob.level, mob.id)
    victim.lastBlow = this.now
    this.report.emit(['aura', victim.foe.id, id], victim.foe.pose.position)
    if (victim.fighter.stunned) this.stopCast(victim)
  }

  private hurt(champion: Champion, amount: number) {
    champion.lastBlow = this.now
    champion.foe.hurt(amount / champion.fighter.stats.maxHealth * 100)
  }

  /** Apply the periodic effects on a mob that are due; returns whether it died of them. */
  private tickMob(mob: Mob) {
    for (const active of mob.fighter.dueTicks(this.now)) {
      const strike = (aura(active.id) as AuraDefinition).tick?.damage
      if (!strike || mob.state === 'evade') continue
      const amount = tickDamage(strike, active, mob.fighter)
      this.report.emit(['tick', mob.id, active.id, amount], mob.position)
      this.damage(mob, amount, typeof active.source === 'string' ? active.source : undefined, amount)
      if (mob.state === 'dead') return true
    }
    return false
  }

  /** Take `amount` health from a mob for the member `source`, who gains `threat`; the mob may die of it. */
  private damage(mob: Mob, amount: number, source: string | undefined, threat: number) {
    mob.health = Math.max(0, mob.health - amount)
    const champion = source === undefined ? undefined : this.champions.get(source)
    if (champion) {
      champion.lastBlow = this.now
      mob.threat.add(champion.foe.id, threat)
    }
    if (mob.health <= 0) return this.kill(mob)
    if (!champion) return
    if (mob.state === 'idle') this.engage(mob, champion.foe.id)
    // Passive mobs never fight back: every blow sends them running again.
    if (mob.species.behaviour.temper === 'passive' && (mob.state === 'fight' || mob.state === 'flee')) {
      mob.state = 'flee'
      mob.since = this.now + FLEE_SECONDS * 1.5
    }
  }

  private kill(mob: Mob) {
    const { species: kind } = mob
    mob.state = 'dead'
    mob.since = this.now
    mob.cast = mob.target = mob.path = undefined
    mob.motion = MOB_MOTION.dead
    mob.fighter.cleanse(true)
    this.report.emit(['die', mob.id], mob.position)
    this.dismiss(mob)
    if (!mob.summoned) this.keeper.bury(mob.id, this.now + kind.respawn)
    for (const id of mob.threat.ids) {
      const champion = this.champions.get(id)
      if (!champion || !canFight(champion) || horizontal(champion.foe.pose.position, mob.position) > EVENT_RANGE) continue
      const { foe } = champion
      const [least, most] = kind.loot.taler
      const taler = least + Math.floor(this.roll() * (most - least + 1))
      if (taler) foe.purse.credit(taler)
      const items: [number, number][] = []
      for (const { item, chance, count: [fewest, top] } of kind.loot.drops ?? []) {
        if (this.roll() >= chance) continue
        const count = fewest + Math.floor(this.roll() * (top - fewest + 1))
        if (foe.character.inventory.add(item, count)) items.push([item, count])
      }
      const xp = mobXp(kind.rank, mob.level, champion.level)
      this.report.emit(['reward', xp, taler, items], undefined, foe.id)
      foe.slain(mob.kind)
      this.gainXp(champion, xp)
    }
    mob.threat.clear()
    // Whoever was attacking it turns to the nearest mob that is still after them.
    for (const champion of this.champions.values()) {
      if (champion.target !== mob.id) continue
      const next = champion.attacking ? this.nextAttacker(champion) : undefined
      champion.target = next?.id ?? champion.target
      champion.attacking = next !== undefined
      champion.queued = undefined
    }
  }

  /** The nearest mob that fights `champion`. */
  private nextAttacker({ foe }: Champion): Mob | undefined {
    let nearest: Mob | undefined, least = TARGET_RANGE
    for (const mob of this.mobs.values()) {
      const distance = horizontal(mob.position, foe.pose.position)
      if (mob.state !== 'fight' || !mob.threat.has(foe.id) || distance >= least) continue
      nearest = mob
      least = distance
    }
    return nearest
  }

  // Players

  private act(champion: Champion, step: number) {
    const { foe, fighter } = champion
    const resource = resourceOf(champion)
    if (!foe.fights) {
      champion.target = champion.cast = champion.queued = undefined
      champion.attacking = false
      return
    }
    if (resource) {
      const change = this.inFight(champion) ? resource.perSecond : resource.atRest
      champion.resource = Math.min(resource.max, Math.max(0, champion.resource + change * step))
    }
    for (const active of fighter.dueTicks(this.now)) {
      if (champion.downed) break
      const { tick } = aura(active.id) as AuraDefinition
      if (tick?.damage) {
        const amount = tickDamage(tick.damage, active, fighter)
        this.report.emit(['tick', foe.id, active.id, amount], foe.pose.position)
        this.hurt(champion, amount)
      } else if (tick?.heal) this.mend(champion, mendAmount(tick.heal, active.power), typeof active.source === 'string' ? active.source : undefined)
    }
    fighter.expire(this.now)
    const target = champion.target === undefined ? undefined : this.mobs.get(champion.target)
    if (champion.target !== undefined && (!target || horizontal(target.position, foe.pose.position) > TARGET_RANGE + 8)) {
      champion.target = undefined
      champion.attacking = false
    }
    if (champion.downed) return
    if (fighter.stunned) {
      champion.queued = undefined
      return this.stopCast(champion)
    }
    if (champion.cast) this.continueCast(champion, champion.cast)
    const { queued } = champion
    if (queued && this.now > queued.until) champion.queued = undefined
    else if (queued && (!champion.cast || champion.cast.auto) && this.now >= champion.gcdUntil) {
      champion.queued = undefined
      this.use(champion, queued.slot, queued.mob, queued.ally)
    }
    if (!champion.cast && champion.attacking && target && target.state !== 'dead') this.autoAttack(champion, target)
  }

  private abilityOf(champion: Champion, slot: number) {
    const entry = classOf(champion).abilities[slot]
    return entry && { ...entry, definition: ability(entry.ability) as AbilityDefinition }
  }

  /** Why the character cannot use `definition` on `mob` right now, or undefined when it can. */
  private outOfReach(champion: Champion, definition: AbilityDefinition, mob: Mob, slack = 1) {
    if (mob.state === 'dead') return 'Dein Ziel ist besiegt.'
    if (mob.state === 'evade') return 'Dein Ziel entkommt.'
    const { position, yaw } = champion.foe.pose
    if (gapTo(position, mob) > definition.range * slack + RANGE_SLACK) return 'Zu weit entfernt.'
    const center = mobMiddle(mob)
    const east = center[0] - position[0], south = center[2] - position[2]
    const flat = Math.hypot(east, south)
    if (flat > mob.body.radius + .6 && (-Math.sin(yaw) * east - Math.cos(yaw) * south) / flat < FACING) return 'Du musst dein Ziel ansehen.'
    const [x, y, z] = mob.position
    // A big body counts as seen as soon as its middle or its top is in view.
    if (!this.sees(championEye(champion), center) && !this.sees(championEye(champion), [x, y + mob.body.height * .95, z])) return 'Dein Ziel ist nicht in Sicht.'
  }

  /**
   * Use the ability on button `slot`. The basic attack of a class only switches the repeating attack on. A deliberate
   * ability replaces a basic attack that is being cast; during another cast or the global cooldown the key press is
   * remembered and carried out right after.
   */
  private use(champion: Champion, slot: number, named?: number, ally?: string) {
    const entry = this.abilityOf(champion, slot)
    if (!entry || champion.downed) return
    const { ability: id, definition, level } = entry
    if (champion.level < level) return this.refuse(champion, `${definition.name} lernst du auf Stufe ${level}.`)
    if (champion.fighter.stunned) return this.refuse(champion, 'Du bist benommen.')
    const chosen = named === undefined ? undefined : this.mobs.get(named)
    if (chosen && chosen.state !== 'dead' && horizontal(chosen.position, champion.foe.pose.position) <= TARGET_RANGE) champion.target = chosen.id
    const mob = champion.target === undefined ? undefined : this.mobs.get(champion.target)
    if (definition.aim === 'enemy' && (!mob || mob.state === 'dead')) return this.refuse(champion, 'Du hast kein Ziel.')
    if (definition.auto) {
      champion.attacking = true
      return
    }
    if ((champion.cast && !champion.cast.auto) || this.now < champion.gcdUntil) {
      champion.queued = { slot, mob: named, ally, until: this.now + QUEUE_WINDOW }
      return
    }
    const boon = champion.fighter.boon(id), cooldown = boon ? 0 : champion.fighter.cooldownLeft(id, this.now)
    if (cooldown > 0 && cooldown <= EARLY_PRESS) {
      champion.queued = { slot, mob: named, ally, until: this.now + QUEUE_WINDOW }
      return
    }
    if (cooldown > 0) return this.refuse(champion, `${definition.name} ist noch nicht bereit.`)
    const resource = resourceOf(champion)
    if (!boon && champion.resource < definition.cost) return this.refuse(champion, `Nicht genug ${resource?.name ?? 'Kraft'}.`)
    if (definition.aim === 'enemy') {
      const refusal = this.outOfReach(champion, definition, mob!)
      if (refusal) return this.refuse(champion, refusal)
      champion.attacking = true
    }
    const friend = definition.aim === 'ally' ? this.friend(champion, definition, ally) : undefined
    this.stopCast(champion)
    champion.gcdUntil = this.now + GLOBAL_COOLDOWN
    if (boon) champion.fighter.lose(boon)
    if (boon || definition.cast <= 0) return this.resolve(champion, id, mob, friend, Boolean(boon))
    this.startCast(champion, id, definition, mob, friend)
  }

  /** The friendly character an ability of `champion` goes to: the named one in range and in sight, else itself. */
  private friend(champion: Champion, definition: AbilityDefinition, ally?: string): Champion {
    const other = ally === undefined ? undefined : this.champions.get(ally)
    if (!other || other === champion || !canFight(other)) return champion
    const from = champion.foe.pose.position, to = other.foe.pose.position
    const near = Math.hypot(from[0] - to[0], from[1] - to[1], from[2] - to[2]) <= definition.range
    return near && this.sees(championEye(champion), chestAt(to)) ? other : champion
  }

  private startCast(champion: Champion, id: AbilityId, definition: AbilityDefinition, mob?: Mob, friend?: Champion, auto?: true) {
    const { foe } = champion
    const seconds = definition.cast / champion.fighter.factor('haste')
    champion.cast = { ability: id, until: this.now + seconds, total: seconds, mob: mob?.id, ally: friend?.foe.id,
      origin: [...foe.pose.position], ...(auto && { auto }) }
    this.report.emit(['cast', foe.id, id, round1(seconds), mob?.id ?? friend?.foe.id ?? null, null], foe.pose.position)
  }

  private stopCast(champion: Champion, reason?: string) {
    if (!champion.cast) return
    champion.cast = undefined
    this.report.emit(['stop', champion.foe.id], champion.foe.pose.position)
    if (reason) this.refuse(champion, reason)
  }

  private continueCast(champion: Champion, cast: PlayerCast) {
    const { position } = champion.foe.pose
    if (Math.hypot(position[0] - cast.origin[0], position[1] - cast.origin[1], position[2] - cast.origin[2]) > CAST_DRIFT) {
      return this.stopCast(champion, cast.auto ? undefined : 'Unterbrochen: Du hast dich bewegt.')
    }
    if (this.now < cast.until) return
    const definition: AbilityDefinition = ability(cast.ability)
    const mob = cast.mob === undefined ? undefined : this.mobs.get(cast.mob)
    if (definition.aim === 'enemy') {
      const refusal = mob ? this.outOfReach(champion, definition, mob, CAST_SLACK) : 'Dein Ziel ist fort.'
      if (refusal) return this.stopCast(champion, cast.auto ? undefined : refusal)
    }
    if (champion.resource < definition.cost) return this.stopCast(champion)
    champion.cast = undefined
    this.resolve(champion, cast.ability, mob, cast.ally === undefined ? undefined : this.champions.get(cast.ally))
  }

  /** Repeat the basic attack of the class on `mob` whenever it is ready and the target in reach. */
  private autoAttack(champion: Champion, mob: Mob) {
    const entry = this.abilityOf(champion, 0)
    if (!entry?.definition.auto) return
    const { ability: id, definition } = entry
    if (this.now < (definition.cast > 0 ? champion.gcdUntil : champion.swingAt) || this.outOfReach(champion, definition, mob)) return
    if (definition.cast > 0) return this.startCast(champion, id, definition, mob, undefined, true)
    champion.swingAt = this.now + definition.cooldown / champion.fighter.factor('haste')
    this.resolve(champion, id, mob)
  }

  /**
   * Let an ability of `champion` land: pay for it unless it is `free`, start its cooldown and apply its effects.
   * Whoever helps a fighting companion joins the fight; helping in peace does not start one.
   */
  private resolve(champion: Champion, id: AbilityId, mob?: Mob, friend?: Champion, free = false) {
    const definition: AbilityDefinition = ability(id)
    const { foe, fighter } = champion
    const resource = resourceOf(champion)
    champion.resource = Math.min(resource?.max ?? 0, Math.max(0, champion.resource - (free ? 0 : definition.cost) + (definition.gain ?? 0)))
    if (definition.cooldown > 0 && !definition.auto) fighter.startCooldown(id, this.now, definition.cooldown)
    if (friend && friend !== champion && this.inFight(friend)) champion.lastBlow = this.now
    const power = fighter.stats.power[definition.delivery]
    const { radius } = definition
    const center: Vec3 | undefined = !radius ? undefined : definition.center === 'self' ? [...foe.pose.position] : mob && [...mob.position]
    const victims = center && radius
      ? [...this.mobs.values()].filter(other => other.state !== 'dead' && other.state !== 'evade' &&
        Math.max(0, horizontal(other.position, center) - other.body.radius) <= radius && Math.abs(other.position[1] - center[1]) <= 5)
      : mob && definition.aim === 'enemy' ? [mob] : []
    if (center) this.report.emit(['burst', foe.id, id, center], center)
    const missed = new Set<Mob>()
    for (const effect of definition.effects) {
      if (effect.kind === 'damage') {
        for (const victim of victims) {
          if (victim.state === 'dead' || victim.state === 'evade') continue
          if (!connects(champion.level, victim.level, this.roll)) {
            missed.add(victim)
            this.report.emit(['miss', foe.id, victim.id, id], victim.position)
            this.damage(victim, 0, foe.id, 1)
            continue
          }
          const { amount, critical } = strikeDamage(effect, power, fighter, victim.fighter, this.roll)
          const flags = (critical ? HIT_CRITICAL : 0) | (amount >= victim.health ? HIT_KILL : 0)
          this.report.emit(['hit', foe.id, victim.id, id, amount, flags], victim.position)
          if (definition.luck && (critical || this.roll() < definition.luck.chance)) this.favour(champion, definition.luck.aura)
          this.damage(victim, amount, foe.id, amount)
        }
      } else if (effect.kind === 'aura') {
        const bearer = effect.self ? champion : (aura(effect.aura) as AuraDefinition).harmful ? undefined : friend ?? champion
        if (bearer) {
          bearer.fighter.gain(effect.aura, this.now, power, champion.level, foe.id)
          this.report.emit(['aura', bearer.foe.id, effect.aura], bearer.foe.pose.position)
        } else for (const victim of victims) this.curse(victim, effect.aura, power, champion, missed.has(victim))
      } else if (effect.kind === 'interrupt') {
        for (const victim of victims) if (!missed.has(victim)) this.breakCast(victim, foe.id)
      } else if (effect.kind === 'rush') {
        if (mob) this.report.emit(['rush', foe.id, mob.id], foe.pose.position)
      } else if (effect.kind === 'heal') this.mend(friend ?? champion, mendAmount(effect, power), foe.id)
      else if (effect.kind === 'threat') {
        if (mob && mob.state !== 'dead' && mob.state !== 'evade') this.damage(mob, 0, foe.id, effect.amount)
      } else if (effect.kind === 'taunt' && mob && mob.state !== 'dead' && mob.state !== 'evade') {
        this.damage(mob, 0, foe.id, 1)
        mob.threat.taunt(foe.id, this.now + effect.seconds)
      }
    }
  }

  /** Luck strikes: the next use of an ability of `champion` is free and instant. */
  private favour(champion: Champion, id: AuraId) {
    if (champion.fighter.has(id)) return
    const empowered = classOf(champion).abilities.find(entry => entry.ability === aura(id).empowers)
    if (!empowered || champion.level < empowered.level) return
    champion.fighter.gain(id, this.now, 0, champion.level, champion.foe.id)
    this.report.emit(['aura', champion.foe.id, id], champion.foe.pose.position)
  }

  /** Put a harmful aura on a mob; bosses shrug off whatever would stop or slow them. */
  private curse(mob: Mob, id: AuraId, power: number, champion: Champion, missed: boolean) {
    if (missed || mob.state === 'dead' || mob.state === 'evade') return
    const { stun, pace }: AuraDefinition = aura(id)
    if (mob.species.unshakable && (stun || pace !== undefined)) return
    mob.fighter.gain(id, this.now, power, champion.level, champion.foe.id)
    this.report.emit(['aura', mob.id, id], mob.position)
    this.damage(mob, 0, champion.foe.id, 2)
  }

  /** Heal `champion` by `amount`; mobs that fight it turn some of their anger on the healer. */
  private mend(champion: Champion, amount: number, healer?: string) {
    if (!canFight(champion)) return
    const missing = champion.fighter.stats.maxHealth - healthOf(champion)
    const healed = Math.min(amount, Math.max(0, missing))
    if (healed < .5) return
    champion.foe.heal(healed / champion.fighter.stats.maxHealth * 100)
    this.report.emit(['mend', champion.foe.id, Math.round(healed)], champion.foe.pose.position)
    if (healer === undefined) return
    for (const mob of this.mobs.values()) {
      if (mob.state === 'fight' && mob.threat.has(champion.foe.id)) mob.threat.add(healer, healed * .5)
    }
  }
}
