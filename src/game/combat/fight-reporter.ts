import type { Vec3 } from '../../world/grid'
import type { CombatSound } from '../sound/combat-sounds'
import { ability, aura } from './abilities'
import type { AbilityDefinition, AbilityId, AuraDefinition } from './abilities'
import { mobBody, species } from './bestiary'
import type { MobFamily, MobKind, MobSpecies } from './bestiary'
import { classAbilities } from './classes'
import type { CombatClient } from './combat-client'
import type { CombatStage } from './combat-control'
import { HIT_CRITICAL, HIT_KILL } from './combat-wire'
import type { CombatEvent } from './combat-wire'
import { damageKinds } from './damage'
import type { FighterRef } from './fighter'
import { mobCenter } from './mob-aim'
import type { MobRoster } from './mob-roster'

type Told<Kind extends CombatEvent[0]> = Extract<CombatEvent, readonly [Kind, ...unknown[]]>
type Tellers = { readonly [Kind in CombatEvent[0]]: (event: Told<Kind>) => void }

/** Something that is seen, heard and counted only once its shot has arrived. */
interface Pending { readonly event: CombatEvent; readonly at: number }

/** What a mob of each body plan sounds like when it begins a fight. */
const voices: Readonly<Record<MobFamily, CombatSound>> = { beast: 'growl', brute: 'roar', crawler: 'chitter', blob: 'gurgle' }

const animalCalls: Partial<Record<MobKind, CombatSound>> = {
  'bristle-boar': 'snort', 'elder-boar': 'snort', 'frost-maul': 'bellow',
}

/** Blocks a charge stops before the edge of the body it runs at. */
const RUSH_GAP = 1.6
/** Seconds after an alarm in which another is spared, as when a whole pack turns at once. */
const ALARM_PAUSE = 2.5
/** How hard the view shakes under a critical blow and under any other the player takes. */
const HEAVY_JOLT = 1
const LIGHT_JOLT = .45

const strikeOf = ({ effects }: AbilityDefinition) => effects.find(effect => effect.kind === 'damage')

/** The kind of damage an ability deals first, which colours its numbers. */
function strikeColor(definition: AbilityDefinition) {
  const strike = strikeOf(definition)
  return strike && damageKinds[strike.type].color
}

/** What a blow of `definition` sounds like where it lands: its material for weapons, its element for spells. */
function strikeSound(definition: AbilityDefinition): CombatSound {
  const strike = strikeOf(definition)
  if (!strike) return 'spell'
  switch (strike.type) {
    case 'blade': return 'cut'
    case 'ley': return 'spell'
    case 'blunt': case 'pierce': return definition.delivery === 'ranged' ? 'thud' : 'blow'
    default: return strike.type
  }
}

/** What an area ability sounds like where it lands: the ground shakes under blows, spells sound like their element. */
function burstSound(id: AbilityId): CombatSound {
  const sound = strikeSound(ability(id))
  return sound === 'cut' ? 'whiff' : sound === 'blow' ? 'quake' : sound
}

/** Tells the displays, the speakers and the own figure what happened in the fights around the player. */
export class FightReporter {
  private pending: Pending[] = []
  private now = 0
  private calmUntil = 0

  constructor(private readonly stage: CombatStage, private readonly roster: MobRoster, private readonly client: CombatClient) {}

  /** Report `event` at `now`, in seconds; what a shot or spell does is told when it has flown to its target. */
  report(event: CombatEvent, now: number) {
    this.now = now
    const flight = this.stage.scene.event(event, this.self)
    if (event[0] === 'cast') this.windUp(event)
    if (flight > 0) {
      this.pending.push({ event, at: now + flight })
      this.launch(event)
    } else this.tell(event)
  }

  /** Tell the blows whose shots have arrived by `now`. */
  arrive(now: number) {
    const due = this.pending.filter(({ at }) => at <= now)
    if (!due.length) return
    this.pending = this.pending.filter(({ at }) => at > now)
    for (const { event } of due) this.tell(event)
  }

  clear() {
    this.pending = []
    this.calmUntil = 0
  }

  private get self() { return this.stage.self() }

  private where(fighter: FighterRef): Vec3 | undefined {
    if (typeof fighter === 'string') return this.stage.locate(fighter)
    const figure = this.roster.get(fighter)
    return figure && mobCenter(figure)
  }

  /** Play a sound where `fighter` is; the own character is heard without a place. */
  private soundAt(kind: CombatSound, fighter: FighterRef, critical?: boolean) {
    this.stage.sound(kind, fighter === this.self ? undefined : this.where(fighter), critical)
  }

  /** Let text float up from mob `id`. */
  private over(id: FighterRef, text: string, tone: string, color?: string) {
    const top = typeof id === 'number' ? this.stage.scene.top(id) : undefined
    if (top) this.stage.display.float(text, tone, top, color)
  }

  /** Let text float up over the head of another player. */
  private above(player: FighterRef, text: string, tone: string) {
    const at = this.where(player)
    if (at) this.stage.display.float(text, tone, [at[0], at[1] + .9, at[2]])
  }

  /** A spell or shot is being prepared: its power is heard to gather. */
  private windUp([, from, id]: Told<'cast'>) {
    const definition: AbilityDefinition = ability(id)
    this.soundAt(definition.delivery === 'ranged' ? 'draw' : 'charge', from)
  }

  /** A shot or spell leaves its user. */
  private launch(event: CombatEvent) {
    if (event[0] !== 'hit' && event[0] !== 'miss') return
    const [, from, , id] = event, definition: AbilityDefinition = ability(id)
    if (from === this.self) this.stage.swing()
    this.soundAt(definition.delivery === 'ranged' ? 'shot' : 'cast', from)
  }

  private tell<Kind extends CombatEvent[0]>(event: Told<Kind>) {
    const teller = this.tellers[event[0] as Kind] as (event: Told<Kind>) => void
    teller(event)
  }

  /** The own arm swings with a blow; for one that flew it already did when it was launched. */
  private strike(from: FighterRef, definition: AbilityDefinition) {
    if (from === this.self && !definition.bolt) this.stage.swing()
  }

  private hit([, from, to, id, amount, flags]: Told<'hit'>) {
    const { stage, self } = this, { display } = stage
    const definition: AbilityDefinition = ability(id), critical = Boolean(flags & HIT_CRITICAL)
    this.strike(from, definition)
    this.soundAt(strikeSound(definition), to, critical)
    if (to === self) {
      stage.sound('hurt', undefined, critical)
      display.floatOnSelf(`−${amount}`, critical ? 'taken crit' : 'taken')
      if (flags & HIT_KILL) this.blame(from)
    } else if (from === self) this.over(to, String(amount), critical ? 'crit' : 'plain', strikeColor(definition))
    if (to === self || critical && from === self) stage.jolt(critical ? HEAVY_JOLT : LIGHT_JOLT)
  }

  /** Name the mob that struck the own character down. */
  private blame(from: FighterRef) {
    const figure = typeof from === 'number' ? this.roster.get(from) : undefined
    if (figure) this.stage.slain(species(figure.kind).name, figure.level)
  }

  private miss([, from, to, id]: Told<'miss'>) {
    const definition: AbilityDefinition = ability(id)
    this.strike(from, definition)
    if (!definition.bolt) this.soundAt('whiff', to)
    if (to === this.self) this.stage.display.floatOnSelf('Verfehlt', 'miss')
    else if (from === this.self) this.over(to, 'Verfehlt', 'miss')
  }

  private tick([, to, id, amount]: Told<'tick'>) {
    const { tick }: AuraDefinition = aura(id)
    if (to === this.self) this.stage.display.floatOnSelf(`−${amount}`, 'taken small')
    else if (to === this.client.target) this.over(to, String(amount), 'small', tick?.damage && damageKinds[tick.damage.type].color)
  }

  private mend([, to, amount]: Told<'mend'>) {
    if (to !== this.self) return this.above(to, `+${amount}`, 'heal')
    this.stage.display.floatOnSelf(`+${amount}`, 'heal')
    this.stage.sound('mend')
  }

  private aura([, to, id]: Told<'aura'>) {
    const { name, harmful, empowers }: AuraDefinition = aura(id)
    if (to === this.self) {
      this.stage.display.floatOnSelf(name, empowers ? 'note proc' : harmful ? 'note harm' : 'note')
      if (empowers) this.stage.sound('proc')
    } else if (to === this.client.target) this.over(to, name, 'note')
  }

  /** A mob died; the fight with it is over, and the next target is the player's choice. */
  private die([, mob]: Told<'die'>) {
    this.soundAt('fall', mob)
    if (mob === this.client.target) this.stage.send({ type: 'combat-target', mob: null })
  }

  /** Only bosses are heard across the whole fight. */
  private say([, mob, text]: Told<'say'>) {
    const figure = this.roster.get(mob)
    if (!figure) return
    const { rank }: MobSpecies = species(figure.kind)
    if (rank === 'boss') this.stage.display.banner(text)
  }

  private level([, who, level]: Told<'level'>) {
    if (who !== this.self) return this.applaud(who, level)
    const learnt = classAbilities(this.client.classId, level).filter(entry => entry.level === level).map(entry => ability(entry.ability).name)
    this.stage.display.banner([`Stufe ${level} erreicht`, ...(learnt.length ? [`Neue Fähigkeit: ${learnt.join(', ')}`] : [])].join('\n'))
    this.stage.fanfare()
  }

  /** A companion reached `level`. */
  private applaud(who: string, level: number) {
    this.above(who, `Stufe ${level}!`, 'note proc')
    this.soundAt('proc', who)
    this.stage.notice(`${this.stage.name(who) ?? 'Ein Mitspieler'} hat Stufe ${level} erreicht.`)
  }

  private refuse([, reason]: Told<'refuse'>) {
    this.stage.display.refuse(reason)
    this.stage.sound('deny')
  }

  private stop([, caster, by]: Told<'stop'>) {
    if (caster === this.self) return this.stage.display.breakCast()
    if (by === undefined) return
    this.over(caster, 'Unterbrochen!', 'note broken')
    this.soundAt('snap', caster)
  }

  private rush([, from, id]: Told<'rush'>) {
    const figure = this.roster.get(id)
    this.soundAt('rush', from)
    if (from !== this.self || !figure) return
    this.stage.swing()
    this.stage.rush(figure.position, mobBody(figure.kind).radius + RUSH_GAP)
  }

  /** A mob turned from one character to another: a warning for the one it attacks now, and for a guardian it slipped from. */
  private turn([, id, foe, from]: Told<'turn'>) {
    const figure = this.roster.get(id)
    const lost = from === this.self && this.client.classId === 'guardian'
    if (!figure || from === null || typeof foe !== 'string' || foe !== this.self && !lost || this.now < this.calmUntil) return
    this.calmUntil = this.now + ALARM_PAUSE
    const { name }: MobSpecies = species(figure.kind)
    this.stage.display.floatOnSelf(`${name} greift ${this.addressed(foe)} an!`, 'note alarm')
    this.stage.sound('alarm')
  }

  /** How the player reads about `character`: as you, or by its name. */
  private addressed(character: string) { return character === this.self ? 'dich' : this.stage.name(character) ?? 'jemand anderen' }

  /** A mob begins a fight and is heard to; a boss is announced. */
  private rouse([, id]: Told<'rouse'>) {
    const figure = this.roster.get(id)
    if (!figure) return
    const { name, family, rank }: MobSpecies = species(figure.kind)
    this.stage.sound(animalCalls[figure.kind] ?? voices[family], mobCenter(figure), rank !== 'normal')
    if (rank !== 'boss') return
    this.stage.display.banner(`${name} stellt sich zum Kampf!`)
    this.stage.jolt(HEAVY_JOLT)
  }

  private readonly tellers: Tellers = {
    hit: event => this.hit(event), miss: event => this.miss(event), tick: event => this.tick(event), mend: event => this.mend(event),
    aura: event => this.aura(event), die: event => this.die(event), say: event => this.say(event), level: event => this.level(event),
    refuse: event => this.refuse(event), stop: event => this.stop(event), rush: event => this.rush(event), rouse: event => this.rouse(event), turn: event => this.turn(event),
    cast: () => {},
    burst: ([, , id, center]) => this.stage.sound(burstSound(id), center),
    evade: ([, mob]) => this.over(mob, 'Entkommt', 'miss'),
    reward: ([, xp, taler, items]) => this.stage.display.reward(xp, taler, items),
    push: ([, east, up, south]) => this.stage.push([east, up, south]),
  }
}
