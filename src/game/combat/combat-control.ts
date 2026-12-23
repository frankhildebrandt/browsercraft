import type { CombatCommand } from '../../multiplayer/protocol'
import type { BlockReader, Vec3 } from '../../world/grid'
import type { CombatSound } from '../sound/combat-sounds'
import { GLOBAL_COOLDOWN, ability, aura } from './abilities'
import type { AbilityDefinition } from './abilities'
import { Allies } from './allies'
import type { AllyView } from './allies'
import type { AllyCard } from './ally-wire'
import { pointers } from './bearings'
import type { Pointer } from './bearings'
import { mobBody, species } from './bestiary'
import type { MobKind, MobSpecies, MobTemper } from './bestiary'
import { ABILITY_SLOTS, classAbilities } from './classes'
import type { ClassId } from './classes'
import { CombatClient } from './combat-client'
import type { CombatView, TargetView } from './combat-client'
import { HIT_KILL } from './combat-wire'
import type { CombatEvent, CombatState } from './combat-wire'
import { FightReporter } from './fight-reporter'
import { Heartbeat } from './heartbeat'
import { aimMob, mobCenter, nextTarget } from './mob-aim'
import { MobRoster, mobAlive } from './mob-roster'
import type { MobChanges, MobFigure } from './mob-roster'
import { xpToNext } from './progress'
import { sightClear } from './sight'

/** The mobs in the scene as the combat control drives them. */
export interface CombatScene {
  sync(figures: readonly MobFigure[]): void
  select(id?: number | null): void
  focus(id?: number): void
  /** Mark the mobs of these species as the ones the player's quests ask for. */
  seek(prey: ReadonlySet<MobKind>): void
  /** A place just above the head of a mob, for text that floats up from it. */
  top(id: number): Vec3 | undefined
  /** Show what an event looks like; `self` is the own character. Returns the seconds until a blow is felt, if it flies. */
  event(event: CombatEvent, self: string): number
  /** Let the own character draw the weapons of its class, or put them away. */
  arm(id?: ClassId): void
  clear(): void
}

/** The combat displays of the play screen as the combat control fills them. */
export interface CombatDisplay {
  render(input: { readonly view?: CombatView; readonly health: number; readonly target?: TargetView; readonly foe?: string; readonly allies: readonly AllyView[]
    readonly pointers: readonly Pointer[]; readonly active: boolean }): void
  float(text: string, tone: string, at: Vec3, color?: string): void
  floatOnSelf(text: string, tone: string, color?: string): void
  banner(text: string): void
  /** Show what a won fight paid. */
  reward(xp: number, taler: number, items: readonly (readonly [item: number, count: number])[]): void
  /** The key of button `slot` was pressed; a `refusal` says why the ability cannot be used. */
  press(slot: number, refusal?: string): void
  /** Say why something cannot be done. */
  refuse(reason: string): void
  /** The own cast was broken off. */
  breakCast(): void
  clear(): void
}

/** A creature on the minimap: its place in the world and the colour of its dot; a `large` dot stands for a boss, a `sought` one for the prey of a quest. */
export interface MapMark { readonly x: number; readonly z: number; readonly color: string; readonly large: boolean; readonly sought: boolean }

/** What the combat control needs from the client around it. */
export interface CombatStage {
  readonly scene: CombatScene
  readonly display: CombatDisplay
  /** Send a command to the island; false while it cannot be reached. */
  send(command: CombatCommand): boolean
  /** The id of the own character on the island. */
  self(): string
  /** Whether the own character is a survival character, the only kind that fights. */
  survival(): boolean
  /** The chest of a player in view, the own one included. */
  locate(player: string): Vec3 | undefined
  /** Whether a place in the world is on the screen, whatever stands in front of it. */
  inView(place: Vec3): boolean
  /** What another player on the island is called. */
  name(player: string): string | undefined
  notice(text: string): void
  /** Play a sound of the fight at a place in the world, or at the own character; a critical hit sounds heavier. */
  sound(kind: CombatSound, at?: Vec3, critical?: boolean): void
  /** Swing the arm of the own figure. */
  swing(): void
  /** Throw the own figure with a velocity in blocks per second. */
  push(velocity: Vec3): void
  /** Let the own figure charge towards `to` and stop `reach` blocks before it. */
  rush(to: Vec3, reach: number): void
  /** Shake the view a little, 1 for a heavy blow. */
  jolt(strength: number): void
  /** The own character was defeated by the mob called `name`. */
  slain(name: string, level: number): void
  /** Celebrate a new level. */
  fanfare(): void
}

/** Where the own character stands and looks, and the island around it. */
export interface CombatStand {
  readonly position: Vec3
  readonly yaw: number
  readonly eye: Vec3
  readonly read: BlockReader
}

/** What the class sheet shows of the character. */
export interface CharacterSheet {
  readonly classId: ClassId
  readonly level: number
  readonly xp: number
  readonly xpNeeded: number
  readonly survival: boolean
  readonly fighting: boolean
}

const temperDots: Readonly<Record<MobTemper, string>> = { hostile: '#ff4d3a', neutral: '#f3c64a', passive: '#8fd07a' }
const NO_TARGET = 'Kein Ziel in Sicht.'

/**
 * The player's side of the combat system on the client: it keeps the mobs and the combat state the server reports,
 * turns key presses and clicks into commands, and tells the scene, the displays and the speakers what a fight looks
 * and sounds like.
 *
 * While the ability bar is active the number keys trigger abilities instead of choosing a hotbar slot. It becomes
 * active when the character takes a target or is drawn into a fight, and steps back when both are over.
 */
export class CombatControl {
  private readonly roster = new MobRoster()
  private readonly client = new CombatClient()
  private readonly companions: Allies
  private readonly reporter: FightReporter
  private readonly heart = new Heartbeat()
  private prey: ReadonlySet<MobKind> = new Set()
  private bar = false
  private drawn = false
  /** Health of the own character in percent, as it was last shown. */
  private health = 100

  constructor(private readonly stage: CombatStage) {
    this.companions = new Allies(stage)
    this.reporter = new FightReporter(stage, this.roster, this.client)
  }

  /** The mobs in view. */
  get figures() { return this.roster.figures }
  /** The living mobs that attack, fight back or are asked for by a quest, for the minimap; a free builder is told of none. */
  get dangers(): MapMark[] {
    if (!this.stage.survival()) return []
    return this.roster.figures.flatMap(figure => {
      const { behaviour: { temper }, rank }: MobSpecies = species(figure.kind), [x, , z] = figure.position
      const sought = this.prey.has(figure.kind)
      return temper === 'passive' && !sought || !mobAlive(figure) ? [] : [{ x, z, color: temperDots[temper], large: rank === 'boss', sought }]
    })
  }
  /** Whether the character has learnt to help others. */
  private get helps() {
    return this.stage.survival() && classAbilities(this.client.classId, this.client.level).some(entry => entry.learnt && ability(entry.ability).aim === 'ally')
  }
  /** Whether the number keys trigger abilities. */
  get barActive() { return this.bar && this.stage.survival() }
  get fighting() { return this.client.fighting }
  /** Whether the character has a target or is in a fight, and its weapons are drawn. */
  get engaged() { return this.drawn }
  /** Share of its walking speed the own character has left. */
  get pace() { return this.client.pace }

  /** Take over mobs that came into view, moved or left. */
  mobs(changes: MobChanges) {
    this.roster.apply(changes)
    this.stage.scene.sync(this.roster.figures)
  }

  /** Take over which species the player's quests ask for. */
  hunt(prey: ReadonlySet<MobKind>) {
    this.prey = prey
    this.stage.scene.seek(prey)
  }

  /** Take over how the other fighting characters on the island are. */
  allies(cards: readonly AllyCard[]) {
    const drawn = this.companions.receive(cards)
    if (this.drawn || !this.stage.survival()) return
    const friend = this.companions.views(this.stage.self()).find(({ id, near }) => near && drawn.includes(id))
    if (friend) this.stage.notice(`${friend.name} kämpft in deiner Nähe. Mit Tab wählst du ein Ziel.`)
  }

  /** Take over the combat state of the own character the server reported at `now`, in seconds. */
  state(state: CombatState, now: number) {
    const { fighting } = this.client
    this.client.receive(state, now)
    this.stage.scene.select(state.target)
    const engaged = state.target !== null || state.fighting
    if (engaged !== this.drawn) this.draw(engaged)
    this.stage.scene.arm(engaged ? this.client.classId : undefined)
    if (state.fighting !== fighting) this.stage.display.floatOnSelf(state.fighting ? 'Kampf beginnt' : 'Kampf vorbei', state.fighting ? 'note harm' : 'note')
  }

  /** Take the weapons and the ability bar out, or put both away. */
  private draw(out: boolean) {
    this.bar = this.drawn = out
    const { classId } = this.client
    if (classId !== 'wanderer') this.stage.sound(out && classId === 'guardian' ? 'unsheathe' : 'stow')
  }

  /** Show and sound what happened in the fights around the player. */
  events(events: readonly CombatEvent[], now: number) {
    for (const event of events) {
      this.client.observe(event, now)
      this.reporter.report(event, now)
    }
    this.face(events)
  }

  /** Forget the island's mobs and fights, as when the player leaves it. */
  clear() {
    this.roster.clear()
    this.client.clear()
    this.companions.clear()
    this.bar = this.drawn = false
    this.reporter.clear()
    const { scene, display } = this.stage
    scene.clear()
    display.clear()
    display.render({ health: 100, allies: [], pointers: [], active: false })
  }

  /**
   * The mob the character looks at, before the block at `blockDistance`; the scene shows its name. Free builders aim
   * at none, and neither does anyone without a `stand`. It also settles whom friendly spells go to.
   */
  aim(stand?: CombatStand, direction?: Vec3, blockDistance = Infinity) {
    const aimed = stand && direction && this.stage.survival()
      ? aimMob(stand.eye, direction, this.roster.figures, blockDistance, stand.read) : undefined
    if (stand && direction && this.helps) this.companions.aim(this.stage.self(), this.health, stand, direction, blockDistance)
    else this.companions.recipient = undefined
    this.stage.scene.focus(aimed)
    return aimed
  }

  /** Take mob `id` as the target and start attacking it. */
  strike(id: number) { this.take(id, true) }

  /** Select the next mob ahead of the character without attacking it. */
  cycle(stand: CombatStand) {
    if (!this.stage.survival()) return
    const next = this.next(stand)
    if (next === undefined) this.refuse(NO_TARGET)
    else this.take(next)
  }

  private refuse(reason: string) {
    this.stage.display.refuse(reason)
    this.stage.sound('deny')
  }

  /** Switch the number keys between the hotbar and the abilities; leaving the abilities also lets go of the target. */
  toggleBar() {
    if (!this.stage.survival()) return this.stage.notice('Kämpfen kannst du im Survival-Modus.')
    this.bar = !this.bar
    if (!this.bar && this.client.target !== null) this.stage.send({ type: 'combat-target', mob: null })
  }

  /**
   * A number key was pressed: use the ability on button `slot` when the ability bar is active. An ability that needs
   * an enemy takes the next mob ahead when the character has no living target. What the client knows to be impossible
   * is refused at once. Returns whether the key was taken.
   */
  press(slot: number, stand: CombatStand, now: number) {
    if (!this.barActive) return false
    const entry = classAbilities(this.client.classId, this.client.level)[slot]
    if (slot >= ABILITY_SLOTS || !entry) return true
    const definition: AbilityDefinition = ability(entry.ability)
    const mob = definition.aim === 'enemy' && !this.target ? this.next(stand) : undefined
    const aimless = definition.aim === 'enemy' && !this.target && mob === undefined
    const ally = definition.aim === 'ally' ? this.companions.recipient : undefined
    const refusal = aimless ? NO_TARGET : this.refusal(slot, now)
    this.stage.display.press(slot, refusal)
    if (refusal) this.stage.sound('deny')
    else this.stage.send({ type: 'combat-use', slot, ...(mob !== undefined && { mob }), ...(ally !== undefined && { ally }) })
    return true
  }

  /** Why the ability on button `slot` cannot be used at `now`, as far as the client can tell. */
  private refusal(slot: number, now: number) {
    const { target } = this, view = this.client.view(now, target && this.gap(target))
    const button = view?.buttons[slot]
    if (!view || !button) return
    const { definition, learnt, level, wait, affordable, inRange } = button
    if (!learnt) return `${definition.name} lernst du auf Stufe ${level}.`
    if (view.auras.some(({ id }) => aura(id).stun)) return 'Du bist benommen.'
    if (wait > GLOBAL_COOLDOWN) return `${definition.name} ist noch nicht bereit.`
    if (!affordable) return `Nicht genug ${view.resource?.name ?? 'Kraft'}.`
    if (target && !inRange) return 'Zu weit entfernt.'
    return this.wasted(definition)
  }

  /**
   * Why `definition` would heal someone who lacks nothing. In a fight a spell that takes time may well be begun
   * before the wound.
   */
  private wasted({ aim, cast, effects }: AbilityDefinition) {
    if (aim !== 'ally' || !effects.some(({ kind }) => kind === 'heal') || cast > 0 && this.client.fighting) return
    const { recipient } = this.companions
    if (recipient === undefined) return this.health >= 100 ? 'Niemand ist verletzt.' : undefined
    if ((this.companions.health(recipient) ?? 0) >= 100) return `${this.stage.name(recipient) ?? 'Dein Mitspieler'} ist unverletzt.`
  }

  /** Ask the island to make the character a member of class `id`. */
  choose(id: ClassId) {
    if (!this.stage.send({ type: 'combat-class', class: id })) this.stage.notice('Die Verbindung zum Spielserver fehlt.')
  }

  /** What the class sheet shows of the character at `now`. */
  sheet(now: number): CharacterSheet {
    const view = this.client.view(now)
    return { classId: this.client.classId, level: this.client.level, xp: view?.xp ?? 0, xpNeeded: view ? view.xpNeeded : xpToNext(1),
      survival: this.stage.survival(), fighting: this.client.fighting }
  }

  /** Draw the combat displays for the moment `now`; `health` is the character's health in percent. A free builder sees none. With its
   * `stand`, arrows point at foes outside the view. */
  show(now: number, health: number, stand?: CombatStand) {
    this.reporter.arrive(now)
    this.health = health
    this.fear(now)
    const target = this.stage.survival() ? this.target : undefined
    const shown = target && this.client.targetView(target, now), breakable = Boolean(shown?.cast && !shown.cast.firm)
    const allies = this.companions.views(this.stage.self())
    const view = this.stage.survival() ? this.client.view(now, target && this.gap(target), breakable) : undefined
    this.stage.display.render({ view, health, target: view && shown,
      foe: view && shown && this.foe(shown, allies), allies: view ? allies : [], pointers: view && stand ? this.pointers(stand, target) : [], active: this.bar && Boolean(view) })
  }

  /** Where the target and the attackers of the own character stand that it cannot see. */
  private pointers({ position, yaw }: CombatStand, target?: MobFigure) {
    const self = this.stage.self()
    return pointers(position, yaw, this.roster.figures.filter(figure => mobAlive(figure) && (figure === target || this.client.attacks(figure.id, self))),
      figure => this.stage.inView(mobCenter(figure)), target?.id)
  }

  /** Whom the target attacks, which is only worth telling while the character does not fight alone. */
  private foe({ foe }: TargetView, allies: readonly AllyView[]) {
    if (typeof foe !== 'string') return
    if (foe !== this.stage.self()) return this.stage.name(foe)
    return allies.some(({ near, fighting }) => near && fighting) ? 'dich' : undefined
  }

  /** Let the player hear and read that its character is about to fall. */
  private fear(now: number) {
    const { warns, beats } = this.heart.step(this.health, this.stage.survival() && this.client.fighting, now)
    if (warns) this.stage.display.floatOnSelf('Wenig Leben!', 'note peril')
    if (beats) this.stage.sound('heart')
  }

  /** Blocks from the own character to the edge of the body of `figure`, as the range of an ability counts them. */
  private gap(figure: MobFigure) {
    const chest = this.stage.locate(this.stage.self())
    if (!chest) return
    const { radius, height } = mobBody(figure.kind), [x, y, z] = figure.position
    const rise = chest[1] - Math.min(y + height, Math.max(y, chest[1]))
    return Math.hypot(Math.max(0, Math.hypot(chest[0] - x, chest[2] - z) - radius), rise)
  }

  /** The living mob the character has selected. */
  private get target() {
    const { target } = this.client
    const figure = target === null ? undefined : this.roster.get(target)
    return figure && mobAlive(figure) ? figure : undefined
  }

  /**
   * A character without a target looks at the first mob that hits it. It does not once it was struck down or the
   * player has put the abilities away.
   */
  private face(events: readonly CombatEvent[]) {
    if (!this.barActive || this.target) return
    const self = this.stage.self()
    const blows = events.filter(event => event[0] === 'hit' && event[2] === self)
    if (blows.some(([, , , , , flags]) => Number(flags) & HIT_KILL)) return
    const attacker = blows.map(([, from]) => typeof from === 'number' ? this.roster.get(from) : undefined).find(figure => figure && mobAlive(figure))
    if (attacker) this.take(attacker.id)
  }

  private take(mob: number, attack?: true) {
    if (!this.stage.survival() || !this.stage.send({ type: 'combat-target', mob, ...(attack && { attack }) })) return
    // A character that was already engaged gets its abilities back at once; otherwise the server's answer brings them.
    if (this.drawn) this.bar = true
  }

  private next({ position, yaw, eye, read }: CombatStand) {
    return nextTarget(position, yaw, this.roster.figures, this.client.target, figure => sightClear(read, eye, mobCenter(figure)))
  }
}
