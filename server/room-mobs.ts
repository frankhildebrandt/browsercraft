import { GLOBAL_COOLDOWN, RANGE_SLACK, ability, aura } from '../src/game/combat/abilities'
import type { AbilityDefinition, AbilityId, AuraDefinition, AuraId } from '../src/game/combat/abilities'
import { isMobKind, mobBody, mobStats, mobXp, species } from '../src/game/combat/bestiary'
import type { MobKind, MobSpecies } from '../src/game/combat/bestiary'
import { classInfo, classStats, isClassId } from '../src/game/combat/classes'
import type { ClassDefinition, ClassId } from '../src/game/combat/classes'
import { HIT_CRITICAL, HIT_KILL, MAX_MOB_ID, MOB_MOTION, TARGET_RANGE, mobPose } from '../src/game/combat/combat-wire'
import type { CombatEvent, CombatState, MobMotion } from '../src/game/combat/combat-wire'
import { Fighter, connects, mendAmount, strikeDamage, tickDamage } from '../src/game/combat/fighter'
import type { Roll } from '../src/game/combat/fighter'
import { movesIn, noticeRange, phaseAt, pickMove } from '../src/game/combat/mob-brain'
import { CAMP_SIZE, MobCamps } from '../src/game/combat/mob-camps'
import type { MobCamp } from '../src/game/combat/mob-camps'
import { gainXp } from '../src/game/combat/progress'
import { ThreatTable } from '../src/game/combat/threat'
import { findStand, standHeight } from '../src/game/npcs/npc-ground'
import { findPath, wanderPath } from '../src/game/npcs/npc-path'
import { EYE } from '../src/game/player'
import type { Pose } from '../src/game/player'
import type { PlayerCharacter } from '../src/game/player-character'
import { sightClear } from '../src/game/combat/sight'
import { blocks } from '../src/blocks/catalog'
import type { CombatCommand, ServerMessage } from '../src/multiplayer/protocol'
import type { Vec3 } from '../src/world/grid'
import type { World } from '../src/world/world'
import { MobAudience } from './mob-audience'
import type { PresentMob } from './mob-audience'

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

type ColumnLoader = (fromX: number, fromZ: number, toX: number, toZ: number) => void

const THINK_STEP = .1
/** Camps this close to a player are populated. */
const SPAWN_RANGE = 64
/** Mobs farther than this from every player leave the room unless they fight. */
const DESPAWN_RANGE = 96
/** Mobs only think with a player this close, where the room keeps the island loaded. */
const WAKE_RANGE = 48
/** Fight events reach players within this distance. */
const EVENT_RANGE = 72
/** Seconds a dead mob stays where it fell. */
const CORPSE_SECONDS = 6
/** Seconds after the last blow for which a character still counts as fighting. */
const FIGHT_MEMORY = 6
/** Seconds without a way to its target after which a mob gives up and walks home. */
const EVADE_AFTER = 5
/** Seconds after which a retreating mob that cannot walk home is put there. */
const EVADE_LIMIT = 14
/** Columns around a mob a detour may lead through. */
const PATH_RADIUS = 14
/** Blocks a character may shift during a cast before it breaks. */
const CAST_DRIFT = .7
/** Tolerance on the range when a cast finishes on a target that moved. */
const CAST_SLACK = 1.25
/** Cosine of the largest angle between the look direction and a target of an attack. */
const FACING = Math.cos(1.4)
/** Bodies wider than this need room beyond the column they stand in. */
const WIDE_BODY = .9
const IDLE_REGEN = .1
const EVADE_REGEN = .3
const FLEE_SECONDS = 4
/** Ids of mobs called by an ability, above those of every camp on the largest island. */
const SUMMON_IDS = 0xf00000
/** Most helpers one mob may have called at a time. */
const SUMMON_CAP = 6
const SETTLE_RETRY = 30
/** Blocks around a camp or an awake mob whose columns are loaded, so it finds its footing. */
const FOOTING = 10
/** Seconds a key press during a cast or the global cooldown is remembered and carried out afterwards. */
const QUEUE_WINDOW = 1.5
/** Seconds between two reports of slowly changing values such as the resource. */
const REPORT_STEP = .2

interface MobCast { ability: AbilityId; until: number; total: number; target?: string; center: Vec3 | null }

/** A mob in the room; times are seconds on the room's combat clock. */
interface Mob {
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

interface PlayerCast { ability: AbilityId; until: number; total: number; mob?: number; ally?: string; origin: Vec3; auto?: true }

/** The combat side of a room member. */
interface Champion {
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

const horizontal = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2])
const heading = (from: Vec3, to: Vec3) => Math.atan2(from[0] - to[0], from[2] - to[2])
const round1 = (value: number) => Math.round(value * 10) / 10

/**
 * The mobs of one island room and the fights players have with them. Camps come from the island seed; their mobs
 * appear when a player comes near, stroll around their home, notice, chase and attack by the behaviour of their
 * species, and give up when they are led too far or cannot reach their target. Players choose a class, select a
 * target and use abilities; the room checks every range, line of sight, cost and cooldown and decides every hit.
 */
export class RoomMobs {
  private readonly camps: MobCamps
  private readonly mobs = new Map<number, Mob>()
  /** When a dead mob of a camp may come back. */
  private readonly graves = new Map<number, number>()
  /** When to look for a stand for a camp member again. */
  private readonly unsettled = new Map<number, number>()
  private readonly champions = new Map<string, Champion>()
  private readonly audience = new MobAudience()
  private events: { at?: Vec3; only?: string; event: CombatEvent }[] = []
  private elapsed = 0
  private now = 0
  private nextSummon = SUMMON_IDS
  /** Mobs whose surroundings were loaded in this step; each such load may generate columns. */
  private footings = 0

  constructor(private readonly world: World, private readonly load: ColumnLoader, private readonly roll: Roll = Math.random) {
    this.camps = new MobCamps(world.terrain, world.seed, world.dock.position)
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
    this.audience.forget(id)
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
    champion.resource = this.resourceOf(champion)?.start ?? 0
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
    this.mobs.set(id, this.create(id, kind, level, home, true, owner))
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
    this.populate(foes)
    this.footings = 0
    for (const mob of [...this.mobs.values()]) {
      mob.awake = mob.state === 'fight' || mob.state === 'flee' || foes.some(foe => horizontal(foe.pose.position, mob.position) <= WAKE_RANGE)
      if (mob.awake) this.think(mob, step)
    }
    this.separate()
    for (const champion of champions) this.act(champion, step)
    this.publish(champions)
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
    this.tell([...this.champions.values()])
  }

  // Members

  private champion(foe: MobFoe): Champion {
    let champion = this.champions.get(foe.id)
    const { class: chosen, level } = foe.character.combat
    const classId: ClassId = isClassId(chosen) ? chosen : 'wanderer'
    if (!champion) {
      champion = { foe, fighter: new Fighter(classStats(classId, level)), classId, level, resource: 0, attacking: false,
        gcdUntil: 0, swingAt: 0, lastBlow: -Infinity, downed: false, sentAt: -Infinity }
      champion.resource = this.resourceOf(champion)?.start ?? 0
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
        champion.resource = this.resourceOf(champion)?.start ?? 0
      }
    }
    return champion
  }

  private resourceOf({ classId }: Champion) { return (classInfo(classId) as ClassDefinition).resource }
  private notice({ foe }: Champion, message: string) { foe.send({ type: 'notice', message }) }
  private healthOf({ foe, fighter }: Champion) { return foe.character.offshore.health / 100 * fighter.stats.maxHealth }
  private able({ foe, downed }: Champion) { return foe.fights && !downed && foe.character.offshore.health > 0 }
  private eye({ foe: { pose: { position: [x, y, z] } } }: Champion): Vec3 { return [x, y + EYE, z] }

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
      this.emit(['level', after.level], undefined, foe.id)
    }
    foe.changed()
  }

  // Mobs: coming and going

  private create(id: number, kind: MobKind, level: number, home: Vec3, summoned = false, owner?: number): Mob {
    const stats = mobStats(kind, level)
    return { id, kind, species: species(kind), level, body: mobBody(kind), fighter: new Fighter(stats), threat: new ThreatTable(),
      home, summoned, owner, position: [...home], yaw: this.roll() * Math.PI * 2 - Math.PI, health: stats.maxHealth, state: 'idle',
      motion: MOB_MOTION.idle, swingAt: 0, phase: -1, fightStart: 0, phaseStart: 0, uses: new Map(), fled: false, since: 0, stuck: 0,
      pathAt: 0, roamAt: this.now + 2 + this.roll() * 8, lookAt: this.now + this.roll() * .3, loadAt: 0, awake: false }
  }

  /**
   * Let the members of the camps near a player appear and send away those nobody is near any more. Settling a camp
   * loads its columns, so at most one camp is settled per step.
   */
  private populate(foes: readonly MobFoe[]) {
    let settled: MobCamp | undefined
    for (const { pose: { position: [x, , z] } } of foes) {
      for (const camp of this.camps.near(x, z, SPAWN_RANGE)) {
        if (settled && settled !== camp) continue
        for (let index = 0; index < camp.count; index++) {
          const id = camp.id * CAMP_SIZE + index
          if (this.mobs.has(id) || this.now < (this.graves.get(id) ?? 0) || this.now < (this.unsettled.get(id) ?? 0)) continue
          settled = camp
          const home = this.settle(camp, index)
          if (!home) {
            this.unsettled.set(id, this.now + SETTLE_RETRY)
            continue
          }
          this.graves.delete(id)
          this.mobs.set(id, this.create(id, camp.kind, camp.level, home))
        }
      }
    }
    for (const mob of this.mobs.values()) {
      if (mob.state === 'fight' || mob.state === 'flee') continue
      if (foes.every(foe => horizontal(foe.pose.position, mob.position) > DESPAWN_RANGE)) this.mobs.delete(mob.id)
    }
  }

  /** A stand for member `index` of `camp`: the first at its anchor, the others on a ring around it. */
  private settle(camp: MobCamp, index: number): Vec3 | undefined {
    const [x, y, z] = camp.anchor
    this.load(x - FOOTING, z - FOOTING, x + FOOTING, z + FOOTING)
    const { radius, height } = mobBody(camp.kind)
    const ring = index ? 1.5 + radius * 2 + index * .7 : 0, angle = index * 2.4 + camp.id
    const stand = findStand(this.world.read, [x + Math.cos(angle) * ring, y, z + Math.sin(angle) * ring], 4, 6)
    return stand && (radius <= WIDE_BODY || this.roomy(radius, height, stand)) ? stand : undefined
  }

  /** Whether a wide body standing at `feet` is clear of blocks above knee height all around. */
  private roomy(radius: number, height: number, [x, y, z]: Vec3) {
    const read = this.world.read
    for (let angle = 0; angle < 8; angle++) {
      const px = Math.floor(x + Math.cos(angle * Math.PI / 4) * radius * .85), pz = Math.floor(z + Math.sin(angle * Math.PI / 4) * radius * .85)
      for (const lift of [1.4, height * .5, height * .9]) {
        if (lift >= 1.4 && blocks[read(px, Math.floor(y + lift), pz)]?.solid) return false
      }
    }
    return true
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
      if (!champion || !this.able(champion) || horizontal(champion.foe.pose.position, mob.position) > WAKE_RANGE + 12) mob.threat.drop(id)
    }
    mob.target = mob.threat.target(mob.target, this.now)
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

  /** The nearest character a hostile mob notices: close enough for its level, on a similar height and in plain sight. */
  private lookout(mob: Mob): Champion | undefined {
    let nearest: Champion | undefined, least = Infinity
    for (const champion of this.champions.values()) {
      const { foe } = champion
      if (!this.able(champion) || foe.away) continue
      const distance = horizontal(foe.pose.position, mob.position)
      const sight = noticeRange(mob.species.behaviour.sight, mob.level, champion.level)
      if (distance > sight || distance >= least || Math.abs(foe.pose.position[1] - mob.position[1]) > 6) continue
      if (!this.sees(this.eyeOf(mob), this.chest(foe.pose.position))) continue
      nearest = champion
      least = distance
    }
    return nearest
  }

  private eyeOf({ position: [x, y, z], body }: Mob): Vec3 { return [x, y + Math.max(.4, body.height * .8), z] }
  private centerOf({ position: [x, y, z], body }: Mob): Vec3 { return [x, y + body.height * .55, z] }
  private chest([x, y, z]: Vec3): Vec3 { return [x, y + 1.1, z] }

  /** Whether nothing solid lies between `from` and `to`. */
  private sees(from: Vec3, to: Vec3) { return sightClear(this.world.read, from, to) }

  /** Distance from the character at `position` to the edge of the body of `mob`. */
  private gap(position: Vec3, mob: Mob) {
    const flat = Math.max(0, horizontal(position, mob.position) - mob.body.radius)
    const chest = position[1] + 1
    const rise = chest - Math.min(mob.position[1] + mob.body.height, Math.max(mob.position[1], chest))
    return Math.hypot(flat, rise)
  }

  private engage(mob: Mob, foe: string, rallied = false) {
    if (mob.state === 'dead' || mob.state === 'evade') return
    mob.threat.add(foe, 1)
    if (mob.state !== 'idle') return
    Object.assign(mob, { state: 'fight', fightStart: this.now, phaseStart: this.now, phase: -1, swingAt: this.now + .5, fled: false, stuck: 0,
      path: undefined })
    mob.uses.clear()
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
    this.emit(['evade', mob.id], mob.position)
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
    else if (!home) return void this.advance(mob, mob.home, mob.species.speed * 1.4, step)
    mob.state = 'idle'
    mob.health = max
    mob.roamAt = this.now + 3 + this.roll() * 6
  }

  private roam(mob: Mob, step: number) {
    const { roam } = mob.species.behaviour
    if (mob.path?.length) {
      mob.motion = MOB_MOTION.walk
      return void this.follow(mob, mob.species.speed * .4 * mob.fighter.pace * step)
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
    this.advance(mob, goal, mob.species.speed * 1.1 * mob.fighter.pace, step)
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
      if (say) this.emit(['say', mob.id, say], mob.position)
      if (gained) fighter.gain(gained, this.now, 0, mob.level, mob.id)
    }
    if (kind.berserk && this.now - mob.fightStart > kind.berserk && !fighter.has('berserk')) {
      fighter.gain('berserk', this.now, 0, mob.level, mob.id)
      this.emit(['say', mob.id, `${kind.name} ist entfesselt!`], mob.position)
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
    const distance = this.gap(position, mob)
    const visible = this.sees(this.eyeOf(mob), this.chest(position))
    mob.yaw = heading(mob.position, position)
    const move = pickMove(movesIn(kind, mob.phase), mob.phase, { now: this.now, fightStart: mob.fightStart, phaseStart: mob.phaseStart,
      lastUse: mob.uses, distance, health })
    if (move && visible) {
      const aimed = move.pick === 'random' ? this.randomFoe(mob) ?? target : target
      mob.stuck = 0
      return this.begin(mob, move.ability, aimed)
    }
    const attack: AbilityDefinition = ability(kind.attack)
    const inReach = distance <= attack.range && visible
    if (inReach) {
      mob.stuck = 0
      if (this.now >= mob.swingAt) {
        mob.swingAt = this.now + Math.max(attack.cooldown, .8) / fighter.factor('haste')
        return this.begin(mob, kind.attack, target)
      }
    }
    // Close in: melee mobs up to their target, ranged ones to the distance they like to keep.
    const hold = behaviour.keep !== undefined ? Math.min(behaviour.keep, attack.range * .8) : attack.range * .55
    if (distance > hold || !visible) {
      mob.motion = MOB_MOTION.run
      const moved = this.advance(mob, position, kind.speed * fighter.pace, step)
      if (!moved && !inReach && fighter.pace > 0) mob.stuck += step
      else if (moved) mob.stuck = Math.max(0, mob.stuck - step * .5)
      if (mob.stuck > EVADE_AFTER) this.evade(mob)
    }
  }

  private randomFoe(mob: Mob) {
    const foes = mob.threat.ids.flatMap(id => this.champions.get(id) ?? []).filter(champion => this.able(champion))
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
    this.emit(['cast', mob.id, id, round1(seconds), target.foe.id, center], mob.position)
  }

  private interrupt(mob: Mob) {
    mob.cast = undefined
    this.emit(['stop', mob.id], mob.position)
  }

  private resolveMob(mob: Mob, id: AbilityId, aimed: string | undefined, center: Vec3 | null) {
    const definition: AbilityDefinition = ability(id)
    const power = mob.fighter.stats.power[definition.delivery]
    let victims: Champion[] = []
    if (center && definition.radius) {
      const radius = definition.radius
      victims = [...this.champions.values()].filter(champion => this.able(champion) &&
        horizontal(champion.foe.pose.position, center) <= radius && Math.abs(champion.foe.pose.position[1] - center[1]) <= 5)
    } else if (definition.aim === 'enemy') {
      const target = aimed === undefined ? undefined : this.champions.get(aimed)
      if (target && this.able(target) && this.gap(target.foe.pose.position, mob) <= definition.range * CAST_SLACK) victims = [target]
      else if (target) this.emit(['miss', mob.id, target.foe.id, id], mob.position)
    }
    if (center && definition.dash) this.dash(mob, center)
    if (center) this.emit(['burst', mob.id, id, center], center)
    for (const effect of definition.effects) {
      if (effect.kind === 'damage') {
        for (const victim of victims) {
          if (victim.downed) continue
          if (!connects(mob.level, victim.level, this.roll)) {
            this.emit(['miss', mob.id, victim.foe.id, id], victim.foe.pose.position)
            continue
          }
          const { amount, critical } = strikeDamage(effect, power, mob.fighter, victim.fighter, this.roll)
          this.emit(['hit', mob.id, victim.foe.id, id, amount, critical ? HIT_CRITICAL : 0], victim.foe.pose.position)
          this.hurt(victim, amount)
        }
      } else if (effect.kind === 'aura') {
        if (effect.self) mob.fighter.gain(effect.aura, this.now, power, mob.level, mob.id)
        else for (const victim of victims) if (!victim.downed) this.afflict(victim, effect.aura, power, mob)
      } else if (effect.kind === 'knockback') {
        for (const victim of victims) {
          if (victim.downed) continue
          const from = center ?? mob.position, [x, , z] = victim.foe.pose.position
          const reach = Math.hypot(x - from[0], z - from[2]) || 1
          this.emit(['push', round1((x - from[0]) / reach * effect.force), round1(effect.force * .55), round1((z - from[2]) / reach * effect.force)],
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

  /** Carry a charging mob to the edge of the place it hits, as far as the ground lets it run. */
  private dash(mob: Mob, center: Vec3) {
    const [x, , z] = mob.position
    const distance = horizontal(mob.position, center)
    const reach = distance - mob.body.radius - 1
    let at = mob.position
    for (let run = .5; run <= reach; run += .5) {
      const nx = x + (center[0] - x) / distance * run, nz = z + (center[2] - z) / distance * run
      const feet = this.stand(mob, nx, nz, at[1])
      if (feet === undefined) break
      at = [nx, feet, nz]
    }
    mob.position = at
    mob.path = undefined
  }

  private afflict(victim: Champion, id: AuraId, power: number, mob: Mob) {
    victim.fighter.gain(id, this.now, power, mob.level, mob.id)
    victim.lastBlow = this.now
    this.emit(['aura', victim.foe.id, id], victim.foe.pose.position)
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
      this.emit(['tick', mob.id, active.id, amount], mob.position)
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
    this.emit(['die', mob.id], mob.position)
    this.dismiss(mob)
    if (!mob.summoned) this.graves.set(mob.id, this.now + kind.respawn)
    for (const id of mob.threat.ids) {
      const champion = this.champions.get(id)
      if (!champion || !this.able(champion) || horizontal(champion.foe.pose.position, mob.position) > EVENT_RANGE) continue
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
      this.emit(['reward', xp, taler, items], undefined, foe.id)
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

  // Mobs: walking

  /** Feet height of `mob` in the column of (`x`, `z`) within a step of `nearY`, with room for a wide body. */
  private stand(mob: Mob, x: number, z: number, nearY: number) {
    const feet = standHeight(this.world.read, Math.floor(x), Math.floor(z), nearY, 1.01)
    if (feet === undefined || mob.body.radius <= WIDE_BODY) return feet
    return this.roomy(mob.body.radius, mob.body.height, [x, feet, z]) ? feet : undefined
  }

  /** Walk `reach` blocks along the planned detour of `mob`. */
  private follow(mob: Mob, reach: number) {
    while (reach > 0 && mob.path?.length) {
      const [x, , z] = mob.position, [wx, wy, wz] = mob.path[0]
      const distance = Math.hypot(wx - x, wz - z)
      if (distance > .01) mob.yaw = heading(mob.position, mob.path[0])
      if (distance <= reach) {
        mob.position = [wx, wy, wz]
        mob.path.shift()
        reach -= distance
      } else {
        const nx = x + (wx - x) / distance * reach, nz = z + (wz - z) / distance * reach
        mob.position = [nx, standHeight(this.world.read, Math.floor(nx), Math.floor(nz), wy, 1.01) ?? wy, nz]
        reach = 0
      }
    }
    if (!mob.path?.length) mob.path = undefined
  }

  /**
   * Move `mob` towards `goal` at `speed`: straight ahead where the ground allows it, else along a detour that is
   * searched at most once a second. Returns whether it got closer.
   */
  private advance(mob: Mob, goal: Vec3, speed: number, step: number): boolean {
    const reach = speed * step
    if (reach <= 0) return false
    if (mob.path?.length) {
      const end = mob.path[mob.path.length - 1]
      if (horizontal(end, goal) <= 3) {
        this.follow(mob, reach)
        return true
      }
      mob.path = undefined
    }
    const [x, y, z] = mob.position
    const distance = horizontal(mob.position, goal)
    if (distance < .05) return true
    const stride = Math.min(reach, distance)
    const nx = x + (goal[0] - x) / distance * stride, nz = z + (goal[2] - z) / distance * stride
    const feet = this.stand(mob, nx, nz, y)
    if (feet !== undefined) {
      mob.yaw = heading(mob.position, goal)
      mob.position = [nx, feet, nz]
      return true
    }
    if (this.now < mob.pathAt) return false
    mob.pathAt = this.now + 1
    const read = this.world.read
    const from = findStand(read, mob.position, 1, 1), to = findStand(read, goal, 2, 2)
    mob.path = from && to ? findPath(read, from, to, { center: mob.position, radius: PATH_RADIUS }) : undefined
    return false
  }

  /** Nudge fighting mobs that stand inside each other apart, so a pack surrounds its target. */
  private separate() {
    const fighting = [...this.mobs.values()].filter(mob => mob.state === 'fight' && !mob.cast)
    for (let first = 0; first < fighting.length; first++) {
      for (let second = first + 1; second < fighting.length; second++) {
        const a = fighting[first], b = fighting[second]
        const space = (a.body.radius + b.body.radius) * .85
        const dx = b.position[0] - a.position[0], dz = b.position[2] - a.position[2]
        const distance = Math.hypot(dx, dz)
        if (distance >= space || Math.abs(a.position[1] - b.position[1]) > 2) continue
        const push = Math.min(.12, (space - distance) / 2)
        const [ux, uz] = distance > .01 ? [dx / distance, dz / distance] : [Math.cos(a.id), Math.sin(a.id)]
        this.shift(a, -ux * push, -uz * push)
        this.shift(b, ux * push, uz * push)
      }
    }
  }

  private shift(mob: Mob, dx: number, dz: number) {
    const [x, y, z] = mob.position
    const feet = this.stand(mob, x + dx, z + dz, y)
    if (feet !== undefined) mob.position = [x + dx, feet, z + dz]
  }

  // Players

  private act(champion: Champion, step: number) {
    const { foe, fighter } = champion
    const resource = this.resourceOf(champion)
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
        this.emit(['tick', foe.id, active.id, amount], foe.pose.position)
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
    const entry = (classInfo(champion.classId) as ClassDefinition).abilities[slot]
    return entry && { ...entry, definition: ability(entry.ability) as AbilityDefinition }
  }

  /** Why the character cannot use `definition` on `mob` right now, or undefined when it can. */
  private outOfReach(champion: Champion, definition: AbilityDefinition, mob: Mob, slack = 1) {
    if (mob.state === 'dead') return 'Dein Ziel ist besiegt.'
    if (mob.state === 'evade') return 'Dein Ziel entkommt.'
    const { position, yaw } = champion.foe.pose
    if (this.gap(position, mob) > definition.range * slack + RANGE_SLACK) return 'Zu weit entfernt.'
    const center = this.centerOf(mob)
    const east = center[0] - position[0], south = center[2] - position[2]
    const flat = Math.hypot(east, south)
    if (flat > mob.body.radius + .6 && (-Math.sin(yaw) * east - Math.cos(yaw) * south) / flat < FACING) return 'Du musst dein Ziel ansehen.'
    const [x, y, z] = mob.position
    // A big body counts as seen as soon as its middle or its top is in view.
    if (!this.sees(this.eye(champion), center) && !this.sees(this.eye(champion), [x, y + mob.body.height * .95, z])) return 'Dein Ziel ist nicht in Sicht.'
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
    if (champion.level < level) return this.notice(champion, `${definition.name} lernst du auf Stufe ${level}.`)
    if (champion.fighter.stunned) return this.notice(champion, 'Du bist benommen.')
    const chosen = named === undefined ? undefined : this.mobs.get(named)
    if (chosen && chosen.state !== 'dead' && horizontal(chosen.position, champion.foe.pose.position) <= TARGET_RANGE) champion.target = chosen.id
    const mob = champion.target === undefined ? undefined : this.mobs.get(champion.target)
    if (definition.aim === 'enemy' && (!mob || mob.state === 'dead')) return this.notice(champion, 'Du hast kein Ziel.')
    if (definition.auto) {
      champion.attacking = true
      return
    }
    if ((champion.cast && !champion.cast.auto) || this.now < champion.gcdUntil) {
      champion.queued = { slot, mob: named, ally, until: this.now + QUEUE_WINDOW }
      return
    }
    const boon = champion.fighter.boon(id)
    if (!boon && !champion.fighter.isReady(id, this.now)) return this.notice(champion, `${definition.name} ist noch nicht bereit.`)
    const resource = this.resourceOf(champion)
    if (!boon && champion.resource < definition.cost) return this.notice(champion, `Nicht genug ${resource?.name ?? 'Kraft'}.`)
    if (definition.aim === 'enemy') {
      const refusal = this.outOfReach(champion, definition, mob!)
      if (refusal) return this.notice(champion, refusal)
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
    if (!other || other === champion || !this.able(other)) return champion
    const from = champion.foe.pose.position, to = other.foe.pose.position
    const near = Math.hypot(from[0] - to[0], from[1] - to[1], from[2] - to[2]) <= definition.range
    return near && this.sees(this.eye(champion), this.chest(to)) ? other : champion
  }

  private startCast(champion: Champion, id: AbilityId, definition: AbilityDefinition, mob?: Mob, friend?: Champion, auto?: true) {
    const { foe } = champion
    const seconds = definition.cast / champion.fighter.factor('haste')
    champion.cast = { ability: id, until: this.now + seconds, total: seconds, mob: mob?.id, ally: friend?.foe.id,
      origin: [...foe.pose.position], ...(auto && { auto }) }
    this.emit(['cast', foe.id, id, round1(seconds), mob?.id ?? friend?.foe.id ?? null, null], foe.pose.position)
  }

  private stopCast(champion: Champion, reason?: string) {
    if (!champion.cast) return
    champion.cast = undefined
    this.emit(['stop', champion.foe.id], champion.foe.pose.position)
    if (reason) this.notice(champion, reason)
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

  /** Let an ability of `champion` land: pay for it unless it is `free`, start its cooldown and apply its effects. */
  private resolve(champion: Champion, id: AbilityId, mob?: Mob, friend?: Champion, free = false) {
    const definition: AbilityDefinition = ability(id)
    const { foe, fighter } = champion
    const resource = this.resourceOf(champion)
    champion.resource = Math.min(resource?.max ?? 0, Math.max(0, champion.resource - (free ? 0 : definition.cost) + (definition.gain ?? 0)))
    if (definition.cooldown > 0 && !definition.auto) fighter.startCooldown(id, this.now, definition.cooldown)
    champion.lastBlow = this.now
    const power = fighter.stats.power[definition.delivery]
    const { radius } = definition
    const center: Vec3 | undefined = !radius ? undefined : definition.center === 'self' ? [...foe.pose.position] : mob && [...mob.position]
    const victims = center && radius
      ? [...this.mobs.values()].filter(other => other.state !== 'dead' && other.state !== 'evade' &&
        Math.max(0, horizontal(other.position, center) - other.body.radius) <= radius && Math.abs(other.position[1] - center[1]) <= 5)
      : mob && definition.aim === 'enemy' ? [mob] : []
    if (center) this.emit(['burst', foe.id, id, center], center)
    const missed = new Set<Mob>()
    for (const effect of definition.effects) {
      if (effect.kind === 'damage') {
        for (const victim of victims) {
          if (victim.state === 'dead' || victim.state === 'evade') continue
          if (!connects(champion.level, victim.level, this.roll)) {
            missed.add(victim)
            this.emit(['miss', foe.id, victim.id, id], victim.position)
            this.damage(victim, 0, foe.id, 1)
            continue
          }
          const { amount, critical } = strikeDamage(effect, power, fighter, victim.fighter, this.roll)
          const flags = (critical ? HIT_CRITICAL : 0) | (amount >= victim.health ? HIT_KILL : 0)
          this.emit(['hit', foe.id, victim.id, id, amount, flags], victim.position)
          if (definition.luck && (critical || this.roll() < definition.luck.chance)) this.favour(champion, definition.luck.aura)
          this.damage(victim, amount, foe.id, amount)
        }
      } else if (effect.kind === 'aura') {
        const bearer = effect.self ? champion : (aura(effect.aura) as AuraDefinition).harmful ? undefined : friend ?? champion
        if (bearer) {
          bearer.fighter.gain(effect.aura, this.now, power, champion.level, foe.id)
          this.emit(['aura', bearer.foe.id, effect.aura], bearer.foe.pose.position)
        } else for (const victim of victims) this.curse(victim, effect.aura, power, champion, missed.has(victim))
      } else if (effect.kind === 'heal') this.mend(friend ?? champion, mendAmount(effect, power), foe.id)
      else if (effect.kind === 'threat') {
        if (mob && mob.state !== 'dead' && mob.state !== 'evade') this.damage(mob, 0, foe.id, effect.amount)
      } else if (effect.kind === 'taunt' && mob && mob.state !== 'dead' && mob.state !== 'evade') {
        this.damage(mob, 0, foe.id, 1)
        if (!mob.species.unshakable) mob.threat.taunt(foe.id, this.now + effect.seconds)
      }
    }
  }

  /** Luck strikes: the next use of an ability of `champion` is free and instant. */
  private favour(champion: Champion, id: AuraId) {
    if (champion.fighter.has(id)) return
    const empowered = (classInfo(champion.classId) as ClassDefinition).abilities.find(entry => entry.ability === aura(id).empowers)
    if (!empowered || champion.level < empowered.level) return
    champion.fighter.gain(id, this.now, 0, champion.level, champion.foe.id)
    this.emit(['aura', champion.foe.id, id], champion.foe.pose.position)
  }

  /** Put a harmful aura on a mob; bosses shrug off whatever would stop or slow them. */
  private curse(mob: Mob, id: AuraId, power: number, champion: Champion, missed: boolean) {
    if (missed || mob.state === 'dead' || mob.state === 'evade') return
    const { stun, pace }: AuraDefinition = aura(id)
    if (mob.species.unshakable && (stun || pace !== undefined)) return
    mob.fighter.gain(id, this.now, power, champion.level, champion.foe.id)
    this.emit(['aura', mob.id, id], mob.position)
    this.damage(mob, 0, champion.foe.id, 2)
  }

  /** Heal `champion` by `amount`; mobs that fight it turn some of their anger on the healer. */
  private mend(champion: Champion, amount: number, healer?: string) {
    if (!this.able(champion)) return
    const missing = champion.fighter.stats.maxHealth - this.healthOf(champion)
    const healed = Math.min(amount, Math.max(0, missing))
    if (healed < .5) return
    champion.foe.heal(healed / champion.fighter.stats.maxHealth * 100)
    this.emit(['mend', champion.foe.id, Math.round(healed)], champion.foe.pose.position)
    if (healer === undefined) return
    for (const mob of this.mobs.values()) {
      if (mob.state === 'fight' && mob.threat.has(champion.foe.id)) mob.threat.add(healer, healed * .5)
    }
  }

  // Reporting

  private emit(event: CombatEvent, at?: Vec3, only?: string) {
    this.events.push({ event, at: at && [...at] as Vec3, only })
  }

  private publish(champions: readonly Champion[]) {
    const present: PresentMob[] = [...this.mobs.values()].map(mob => ({
      card: { id: mob.id, kind: mob.kind, level: mob.level },
      pose: mobPose(mob.id, mob.position, mob.yaw, mob.state === 'dead' ? MOB_MOTION.dead : mob.motion, mob.health / mob.fighter.stats.maxHealth),
    }))
    for (const { foe } of champions) {
      const update = this.audience.update(foe.id, foe.pose.position, present)
      if (update) foe.send(update)
    }
    this.tell(champions)
  }

  /** Send members the events they can perceive and their own state. */
  private tell(champions: readonly Champion[]) {
    const events = this.events
    this.events = []
    for (const champion of champions) {
      const { foe } = champion
      const { position } = foe.pose
      const heard = events.filter(({ at, only }) => only === undefined ? at !== undefined && horizontal(at, position) <= EVENT_RANGE : only === foe.id)
      if (heard.length) foe.send({ type: 'combat-events', events: heard.map(({ event }) => event) })
      this.report(champion)
    }
  }

  /**
   * Send a member its combat state when something started or ended; the client counts running timers down by itself.
   * Values that creep, such as the resource, follow a few times a second.
   */
  private report(champion: Champion) {
    const { foe, fighter, cast } = champion
    const cooldowns = (classInfo(champion.classId) as ClassDefinition).abilities.map(({ ability: id }) => round1(fighter.cooldownLeft(id, this.now)))
    const state: CombatState = {
      ...(champion.classId !== 'wanderer' && { class: champion.classId }),
      level: champion.level, xp: foe.character.combat.xp, maxHealth: fighter.stats.maxHealth, resource: Math.round(champion.resource),
      target: champion.target ?? null, attacking: champion.attacking, fighting: foe.fights && this.inFight(champion),
      gcd: round1(Math.max(0, champion.gcdUntil - this.now)), cooldowns,
      ...(cast && { cast: [cast.ability, round1(Math.max(0, cast.until - this.now)), round1(cast.total)] as const }),
      auras: fighter.auras.map(({ id, until }) => [id, round1(until - this.now)] as const), pace: fighter.pace,
    }
    const tenth = (time: number) => Math.round(time * 10)
    const urgent = JSON.stringify([state.class, state.level, state.xp, state.maxHealth, state.target, state.attacking, state.fighting, state.pace,
      cast && [cast.ability, tenth(cast.until)], fighter.auras.map(({ id, until }) => [id, tenth(until)]),
      cooldowns.map(left => left > 0 && tenth(this.now + left)), state.gcd > 0 && tenth(champion.gcdUntil)])
    const slow = `${urgent}${state.resource}`
    if (slow === champion.sentState || (urgent === champion.sentKey && this.now - champion.sentAt < REPORT_STEP)) return
    champion.sentKey = urgent
    champion.sentState = slow
    champion.sentAt = this.now
    foe.send({ type: 'combat', ...state })
  }
}
