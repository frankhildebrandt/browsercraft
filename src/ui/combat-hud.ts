import { ability } from '../game/combat/abilities'
import { classInfo } from '../game/combat/classes'
import type { ClassId } from '../game/combat/classes'
import type { AllyView } from '../game/combat/allies'
import type { CastView, CombatView, TargetView } from '../game/combat/combat-client'
import { CRITICAL_HEALTH } from '../game/combat/heartbeat'
import type { Pointer } from '../game/combat/bearings'
import type { MobKind } from '../game/combat/bestiary'
import type { QuestView } from '../game/quests/quest-types'
import type { Vec3 } from '../world/grid'
import { AbilityBar } from './ability-bar'
import { AllyFrames } from './ally-frames'
import { CastBar } from './cast-bar'
import { CombatText } from './combat-text'
import { by } from './elements'
import { FoePointers } from './foe-pointers'
import { clampShare, fill, flash, show, write } from './hud-writes'
import { LootFeed } from './loot-feed'
import { Notice } from './notice'
import { PlayNews } from './play-news'
import { classCrest, mobPortrait, portraitRank } from './portraits'
import { UnitFrame } from './unit-frame'
import type { UnitView } from './unit-frame'

/** What the combat displays show at one moment. */
export interface CombatHudInput {
  /** The combat side of the character; without it nothing is shown, as for a free builder. */
  readonly view?: CombatView
  /** Health of the character in percent of its full health. */
  readonly health: number
  readonly target?: TargetView
  /** Whom the target attacks, as the player reads it. */
  readonly foe?: string
  /** The other fighting characters on the island. */
  readonly allies: readonly AllyView[]
  /** Where foes outside the view stand. */
  readonly pointers: readonly Pointer[]
  /** The number keys trigger abilities instead of choosing a hotbar slot. */
  readonly active: boolean
}

const BANNER_SECONDS = 4.5
const REFUSAL_SECONDS = 1.8
const PROGRESS_SECONDS = 3.2
const FINISHED_SECONDS = 4.4
/** Loss in percent of the full health that reddens the edge of the view at once. */
const WOUND_LOSS = 1
const WOUND_MS = 420

const whole = new Intl.NumberFormat('de', { maximumFractionDigits: 0 })
const named = ({ ability: id, left, total }: CastView) => ({ name: ability(id).name, left, total })

const ownUnit = (view: CombatView, health: number): UnitView => ({
  portrait: view.classId, name: classInfo(view.classId).name, level: view.level, detail: view.fighting ? 'Im Kampf' : '',
  health: Math.ceil(health / 100 * view.maxHealth), maxHealth: view.maxHealth, auras: view.auras, resource: view.resource,
})

const targetUnit = ({ kind, name, level, rank, health, maxHealth, auras, cast }: TargetView): UnitView => ({
  portrait: kind, name, level, detail: rank, health, maxHealth, auras, ...(cast && { cast: { ...named(cast), firm: cast.firm } }),
})

/**
 * The combat displays of the play screen: the frames of the character and of the selected mob, the character's cast
 * bar, the ability bar, the experience bar below it, and the text that floats up where something is hit.
 */
export class CombatHud {
  private readonly frames = by('combat-frames')
  private readonly player = new UnitFrame(by('combat-player'), id => classCrest(id as ClassId))
  private readonly target = new UnitFrame(by('combat-target'), kind => mobPortrait(kind as MobKind))
  private readonly allies = new AllyFrames(by('combat-allies'))
  private readonly pointers = new FoePointers(by('foe-pointers'))
  private readonly cast = new CastBar(by('combat-cast'))
  private readonly barNode = by('combat-bar')
  private readonly bar = new AbilityBar(this.barNode, slot => this.onAbility?.(slot))
  private readonly hint = by('combat-hint')
  private readonly experience = by('combat-xp')
  private readonly experienceFill = by('combat-xp-fill')
  private readonly experienceText = by('combat-xp-text')
  private readonly wound = by('combat-wound')
  private readonly text = new CombatText(by('combat-text'))
  private readonly bannerLine = new Notice(by('combat-banner'), BANNER_SECONDS)
  private readonly refusal = new Notice(by('combat-refusal'), REFUSAL_SECONDS)
  private readonly progressLine = new Notice(by('quest-progress'), PROGRESS_SECONDS)
  private readonly finishedLine = new Notice(by('quest-finished'), FINISHED_SECONDS)
  private readonly news = new PlayNews()
  private readonly loot: LootFeed
  private health = 100

  /** Hears of a click on ability `slot`. */
  onAbility?: (slot: number) => void

  constructor(icon: (id: number) => string) { this.loot = new LootFeed(by('loot-feed'), icon) }

  /** Draw the frames, the cast bars and the ability bar; cheap enough to call every frame. */
  render({ view, health, target, foe, allies, pointers, active }: CombatHudInput) {
    show(this.frames, Boolean(view))
    show(this.barNode, Boolean(view))
    show(this.experience, Boolean(view))
    this.renderWound(view ? health : 100)
    this.pointers.render(pointers)
    this.cast.render(view?.cast && named(view.cast))
    if (!view) return
    this.player.render(ownUnit(view, health))
    this.player.node.classList.toggle('critical', health < CRITICAL_HEALTH)
    this.frames.classList.toggle('fighting', view.fighting)
    show(this.hint, view.classId === 'wanderer')
    this.renderTarget(target, foe)
    this.allies.render(allies)
    fill(this.experienceFill, view.xpNeeded ? view.xp / view.xpNeeded : 1)
    write(this.experienceText, view.xpNeeded ? `Stufe ${view.level} · ${whole.format(view.xp)} / ${whole.format(view.xpNeeded)} EP` : 'Höchste Stufe')
    this.bar.render(view, active)
  }

  private renderTarget(target?: TargetView, foe?: string) {
    this.target.render(target && { ...targetUnit(target), ...(foe && { foe: `greift ${foe} an` }) })
    this.target.node.classList.toggle('on-me', foe === 'dich')
    if (!target) return
    const { dataset } = this.target.node
    dataset.temper = target.temper
    dataset.threat = target.threat
    dataset.rank = portraitRank(target.kind)
  }

  /** Redden the edge of the view after a loss of health, the more the harder, and keep it red while little is left. */
  private renderWound(health: number) {
    const loss = this.health - health
    this.health = health
    this.wound.classList.toggle('critical', health > 0 && health < CRITICAL_HEALTH)
    if (loss < WOUND_LOSS) return
    this.wound.animate([{ opacity: clampShare(.35 + loss / 30) }, { opacity: 0 }], { duration: WOUND_MS, easing: 'ease-out' })
  }

  /** Let the button of a pressed key go down; a `refusal` says in red why nothing happens. */
  press(slot: number, refusal?: string) {
    this.bar.press(slot, refusal !== undefined)
    if (refusal !== undefined) this.refuse(refusal)
  }

  /** Say in red why something cannot be done. */
  refuse(reason: string) { this.refusal.say(reason) }

  /** The own cast was broken off. */
  breakCast() { this.cast.fail() }

  float(text: string, tone: string, at: Vec3, color?: string) { this.text.float(text, tone, at, color) }
  floatOnSelf(text: string, tone: string, color?: string) { this.text.floatOnSelf(text, tone, color) }
  frame(dt: number, project: (point: Vec3) => readonly [number, number] | undefined) { this.text.frame(dt, project) }

  /** Call something out across the screen: a boss that changes its fight, or a new level. */
  banner(text: string) { this.news.tell(() => this.bannerLine.say(text)) }

  /** Keep big news back while a menu covers the play screen. */
  hold(held: boolean) { this.news.hold(held) }

  /** Celebrate a quest that was handed in, together with what it paid. */
  finished({ title, reward: { xp = 0, taler, items } }: Pick<QuestView, 'title' | 'reward'>) {
    this.news.tell(() => {
      this.finishedLine.say(title)
      this.reward(xp, taler, items.map(({ id, count }) => [id, count]))
    })
  }

  /** Say how much further the player got with its quests. */
  progress(gains: readonly string[]) { if (gains.length) this.progressLine.say(gains.join(' · ')) }

  /** Show what a won fight or a quest paid: experience, Taler and items. */
  reward(xp: number, taler: number, items: readonly (readonly [item: number, count: number])[]) {
    if (xp) {
      this.text.floatOnSelf(`+${whole.format(xp)} EP`, 'xp')
      flash(this.experience, 'gained')
    }
    this.loot.add(taler, items)
  }

  /** Remove everything that floats or fades, as when the island changes. */
  clear() {
    this.text.clear()
    this.loot.clear()
    this.news.clear()
    for (const line of [this.bannerLine, this.refusal, this.progressLine, this.finishedLine]) line.hide()
  }
}
