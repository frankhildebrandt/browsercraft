import { itemInfo } from '../../items/catalog'
import type { CombatCommand } from '../../multiplayer/protocol'
import type { BlockReader, Vec3 } from '../../world/grid'
import type { CombatSound } from '../sound/combat-sounds'
import { formatTaler } from '../wallet/taler-format'
import { ability, aura } from './abilities'
import type { AbilityDefinition, AuraDefinition } from './abilities'
import { species } from './bestiary'
import type { MobSpecies } from './bestiary'
import { ABILITY_SLOTS, classAbilities } from './classes'
import type { ClassId } from './classes'
import { CombatClient } from './combat-client'
import type { CombatView, TargetView } from './combat-client'
import { HIT_CRITICAL } from './combat-wire'
import type { CombatEvent, CombatState } from './combat-wire'
import { damageKinds } from './damage'
import type { FighterRef } from './fighter'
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
  /** A place just above the head of a mob, for text that floats up from it. */
  top(id: number): Vec3 | undefined
  event(event: CombatEvent, locate: (player: string) => Vec3 | undefined): void
  clear(): void
}

/** The combat displays of the play screen as the combat control fills them. */
export interface CombatDisplay {
  render(input: { readonly view?: CombatView; readonly health: number; readonly target?: TargetView; readonly active: boolean }): void
  float(text: string, tone: string, at: Vec3, color?: string): void
  floatOnSelf(text: string, tone: string, color?: string): void
  banner(text: string): void
  log(text: string): void
  clear(): void
}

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
  notice(text: string): void
  /** Play a sound of the fight at a place in the world, or at the own character. */
  sound(kind: CombatSound, at?: Vec3): void
  /** Swing the arm of the own figure. */
  swing(): void
  /** Throw the own figure with a velocity in blocks per second. */
  push(velocity: Vec3): void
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

const NO_TARGET = 'Kein Ziel in Sicht.'

/** The kind of damage an ability deals first, which colours its numbers. */
function strikeColor({ effects }: AbilityDefinition) {
  const strike = effects.find(effect => effect.kind === 'damage')
  return strike?.kind === 'damage' ? damageKinds[strike.type].color : undefined
}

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
  private bar = false
  private engaged = false

  constructor(private readonly stage: CombatStage) {}

  /** The mobs in view. */
  get figures() { return this.roster.figures }
  /** Whether the number keys trigger abilities. */
  get barActive() { return this.bar && this.stage.survival() }
  get fighting() { return this.client.fighting }
  /** Share of its walking speed the own character has left. */
  get pace() { return this.client.pace }

  /** Take over mobs that came into view, moved or left. */
  mobs(changes: MobChanges) {
    this.roster.apply(changes)
    this.stage.scene.sync(this.roster.figures)
  }

  /** Take over the combat state of the own character the server reported at `now`, in seconds. */
  state(state: CombatState, now: number) {
    this.client.receive(state, now)
    this.stage.scene.select(state.target)
    const engaged = state.target !== null || state.fighting
    if (engaged !== this.engaged) this.bar = engaged
    this.engaged = engaged
  }

  /** Show and sound what happened in the fights around the player. */
  events(events: readonly CombatEvent[], now: number) {
    for (const event of events) {
      this.client.observe(event, now)
      this.stage.scene.event(event, this.stage.locate)
      this.tell(event)
    }
  }

  /** Forget the island's mobs and fights, as when the player leaves it. */
  clear() {
    this.roster.clear()
    this.client.clear()
    this.bar = this.engaged = false
    const { scene, display } = this.stage
    scene.clear()
    display.clear()
    display.render({ health: 100, active: false })
  }

  /**
   * The mob the character looks at, before the block at `blockDistance`; the scene shows its name. Free builders aim
   * at none, and neither does anyone without a `stand`.
   */
  aim(stand?: CombatStand, direction?: Vec3, blockDistance = Infinity) {
    const aimed = stand && direction && this.stage.survival()
      ? aimMob(stand.eye, direction, this.roster.figures, blockDistance, stand.read) : undefined
    this.stage.scene.focus(aimed)
    return aimed
  }

  /** Take mob `id` as the target and start attacking it. */
  strike(id: number) { this.take(id, true) }

  /** Select the next mob ahead of the character without attacking it. */
  cycle(stand: CombatStand) {
    if (!this.stage.survival()) return
    const next = this.next(stand)
    if (next === undefined) this.stage.notice(NO_TARGET)
    else this.take(next)
  }

  /** Switch the number keys between the hotbar and the abilities; leaving the abilities also lets go of the target. */
  toggleBar() {
    if (!this.stage.survival()) return this.stage.notice('Kämpfen kannst du im Survival-Modus.')
    this.bar = !this.bar
    if (!this.bar && this.client.target !== null) this.stage.send({ type: 'combat-target', mob: null })
  }

  /**
   * A number key was pressed: use the ability on button `slot` when the ability bar is active. An ability that needs
   * an enemy takes the next mob ahead when the character has no living target. Returns whether the key was taken.
   */
  press(slot: number, stand: CombatStand) {
    if (!this.barActive) return false
    const entry = classAbilities(this.client.classId, this.client.level)[slot]
    if (slot >= ABILITY_SLOTS || !entry) return true
    const definition: AbilityDefinition = ability(entry.ability)
    let mob: number | undefined
    if (definition.aim === 'enemy' && !this.target) {
      mob = this.next(stand)
      if (mob === undefined) {
        this.stage.notice(NO_TARGET)
        return true
      }
    }
    this.stage.send({ type: 'combat-use', slot, ...(mob !== undefined && { mob }) })
    return true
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

  /** Draw the combat displays for the moment `now`; `health` is the character's health in percent. A free builder sees none. */
  show(now: number, health: number) {
    const view = this.stage.survival() ? this.client.view(now) : undefined
    const target = view && this.target
    this.stage.display.render({ view, health, target: target && this.client.targetView(target, now), active: this.bar && Boolean(view) })
  }

  /** The living mob the character has selected. */
  private get target() {
    const { target } = this.client
    const figure = target === null ? undefined : this.roster.get(target)
    return figure && mobAlive(figure) ? figure : undefined
  }

  private take(mob: number, attack?: true) {
    if (!this.stage.survival() || !this.stage.send({ type: 'combat-target', mob, ...(attack && { attack }) })) return
    // A character that was already engaged gets its abilities back at once; otherwise the server's answer brings them.
    if (this.engaged) this.bar = true
  }

  private next({ position, yaw, eye, read }: CombatStand) {
    return nextTarget(position, yaw, this.roster.figures, this.client.target, figure => sightClear(read, eye, mobCenter(figure)))
  }

  private where(fighter: FighterRef): Vec3 | undefined {
    if (typeof fighter === 'string') return this.stage.locate(fighter)
    const figure = this.roster.get(fighter)
    return figure && mobCenter(figure)
  }

  /** Let text float up from mob `id`. */
  private over(id: FighterRef, text: string, tone: string, color?: string) {
    const top = typeof id === 'number' ? this.stage.scene.top(id) : undefined
    if (top) this.stage.display.float(text, tone, top, color)
  }

  private tell(event: CombatEvent) {
    const { stage } = this
    const { display } = stage
    const self = stage.self()
    if (event[0] === 'hit' || event[0] === 'miss') {
      const [type, from, to, id] = event
      const definition: AbilityDefinition = ability(id)
      const landed = type === 'hit'
      if (from === self) stage.swing()
      if (to === self) {
        if (landed) stage.sound('hurt')
      } else if (landed || definition.delivery !== 'melee') {
        stage.sound(definition.delivery === 'melee' ? 'blow' : definition.delivery === 'ranged' ? 'shot' : 'spell', this.where(to))
      }
      if (event[0] === 'miss') {
        if (to === self) display.floatOnSelf('Verfehlt', 'miss')
        else if (from === self) this.over(to, 'Verfehlt', 'miss')
        return
      }
      const [, , , , amount, flags] = event
      const critical = Boolean(flags & HIT_CRITICAL)
      if (to === self) display.floatOnSelf(`−${amount}`, critical ? 'taken crit' : 'taken')
      else if (from === self) this.over(to, String(amount), critical ? 'crit' : 'plain', strikeColor(definition))
    } else if (event[0] === 'tick') {
      const [, to, id, amount] = event
      const { tick }: AuraDefinition = aura(id)
      if (to === self) display.floatOnSelf(`−${amount}`, 'taken small')
      else if (to === this.client.target) this.over(to, String(amount), 'small', tick?.damage && damageKinds[tick.damage.type].color)
    } else if (event[0] === 'mend') {
      const [, to, amount] = event
      if (to === self) {
        display.floatOnSelf(`+${amount}`, 'heal')
        stage.sound('mend')
      } else {
        const at = this.where(to)
        if (at) display.float(`+${amount}`, 'heal', [at[0], at[1] + .9, at[2]])
      }
    } else if (event[0] === 'aura') {
      const [, to, id] = event
      const { name, harmful }: AuraDefinition = aura(id)
      if (to === self) display.floatOnSelf(name, harmful ? 'note harm' : 'note')
      else if (to === this.client.target) this.over(to, name, 'note')
    } else if (event[0] === 'burst') stage.sound('quake', event[3])
    else if (event[0] === 'die') {
      // The fight with it is over; the next target is the player's choice.
      if (event[1] === this.client.target) stage.send({ type: 'combat-target', mob: null })
    } else if (event[0] === 'evade') this.over(event[1], 'Entkommt', 'miss')
    else if (event[0] === 'say') {
      const figure = this.roster.get(event[1])
      const kind: MobSpecies | undefined = figure && species(figure.kind)
      if (kind?.rank === 'boss') display.banner(`${kind.name}: ${event[2]}`)
    } else if (event[0] === 'reward') {
      const [, xp, taler, items] = event
      const parts = [...(xp ? [`+${xp} EP`] : []), ...(taler ? [`+${formatTaler(taler)} Taler`] : []),
        ...items.map(([item, count]) => `${count} × ${itemInfo(item)?.name ?? 'Beute'}`)]
      if (parts.length) display.log(parts.join(' · '))
    } else if (event[0] === 'level') {
      const level = event[1]
      display.banner(`Stufe ${level} erreicht`)
      stage.fanfare()
      const learnt = classAbilities(this.client.classId, level).filter(entry => entry.level === level)
        .map(entry => (ability(entry.ability) as AbilityDefinition).name)
      if (learnt.length) stage.notice(`Neue Fähigkeit: ${learnt.join(', ')}`)
    } else if (event[0] === 'push') stage.push([event[1], event[2], event[3]])
  }
}
