import { Group } from 'three'
import type { Sprite } from 'three'
import type { AbilityId } from '../../game/combat/abilities'
import { ability } from '../../game/combat/abilities'
import { mobRanks, species } from '../../game/combat/bestiary'
import type { MobSpecies } from '../../game/combat/bestiary'
import { holdsCast } from '../../game/combat/mob-brain'
import type { MobFigure } from '../../game/combat/mob-roster'
import { disposeLabel } from '../npc-labels'
import { LabelBar, PLATE_RISE, alertSign, castLabel, mobNameplate, temperColors } from './mob-labels'

const BAR_WIDTH = 1.1
const HEALTH_HEIGHT = .1
const CAST_HEIGHT = .085
/** Blocks the cast bar hangs below the health bar and the name stands above it. */
const CAST_DROP = .15
const NAME_LIFT = .07
/** Height of the health bar and the name in blocks at scale 1. */
export const TAG_RISE = NAME_LIFT + PLATE_RISE
/** How far a cast bar with its label reaches below the health bar. */
const CAST_DEPTH = .4
const CAST_COLOR = 0xf0b23a
/** A cast nothing can break off is grey. */
const FIRM_COLOR = 0x9aa4aa
const ALERT_SECONDS = 1.1

/** How much of the tag of a mob is shown, and whether a quest asks for it. */
interface TagState { readonly name: boolean; readonly health: boolean; readonly cast: number | undefined; readonly prey: boolean }

/** Everything written over the head of a mob: its name, its health, the spell it casts and that it noticed someone. */
export class MobTag {
  readonly object = new Group()
  private name?: Sprite
  private prey = false
  private health?: LabelBar
  private cast?: { readonly bar: LabelBar; readonly label: Sprite }
  private alert?: { readonly sprite: Sprite; age: number }

  constructor(private readonly figure: Pick<MobFigure, 'kind' | 'level'>) {}

  /** Bring the tag up to date for a mob with `health` left. */
  update({ name, health: hurt, cast, prey }: TagState, health: number, dt: number) {
    if (name && (!this.name || prey !== this.prey)) this.write(prey)
    if (this.name) this.name.visible = name
    if (hurt && !this.health) {
      const { behaviour }: MobSpecies = species(this.figure.kind)
      this.health = new LabelBar(BAR_WIDTH, HEALTH_HEIGHT, temperColors[behaviour.temper].bar)
      this.object.add(this.health.object)
    }
    if (this.health) {
      this.health.object.visible = hurt
      this.health.set(health, dt)
    }
    if (cast === undefined) this.still()
    else this.cast?.bar.set(cast, dt)
    this.fade(dt)
  }

  /** What the tag covers at scale 1, from the line of the health bar; undefined while nothing of it shows. */
  get extent() {
    if (!this.name?.visible) return
    return { width: Math.max(BAR_WIDTH, this.name.userData.width), above: TAG_RISE, below: this.cast ? CAST_DEPTH : HEALTH_HEIGHT / 2 }
  }

  /** Begin to show the cast of ability `id`. */
  winds(id: AbilityId) {
    this.still()
    const bar = new LabelBar(BAR_WIDTH, CAST_HEIGHT, holdsCast(species(this.figure.kind), id) ? FIRM_COLOR : CAST_COLOR), label = castLabel(ability(id).name)
    bar.object.position.y = -CAST_DROP
    label.center.set(.5, 1)
    label.scale.multiplyScalar(.8)
    label.position.y = -CAST_DROP - CAST_HEIGHT / 2 - .02
    this.object.add(bar.object, label)
    this.cast = { bar, label }
  }

  /** The mob has noticed someone: a red sign jumps up over its name. */
  startle() {
    this.calm()
    this.alert = { sprite: alertSign(), age: 0 }
    this.object.add(this.alert.sprite)
  }

  dispose() {
    this.still()
    this.calm()
    if (this.name) disposeLabel(this.name)
    this.health?.dispose()
  }

  /** Write the name, anew when the mob becomes the prey of a quest or stops being one. */
  private write(prey: boolean) {
    if (this.name) {
      this.name.removeFromParent()
      disposeLabel(this.name)
    }
    this.prey = prey
    const { kind, level } = this.figure, { name, rank, behaviour }: MobSpecies = species(kind)
    this.name = mobNameplate(name, level, mobRanks[rank].name, behaviour.temper, prey)
    this.name.position.y = NAME_LIFT
    this.object.add(this.name)
  }

  private fade(dt: number) {
    if (this.alert) {
      const { sprite } = this.alert, progress = (this.alert.age += dt) / ALERT_SECONDS
      sprite.position.y = PLATE_RISE + NAME_LIFT + .22 * Math.sin(Math.min(1, progress * 4) * Math.PI / 2)
      sprite.material.opacity = Math.min(1, (1 - progress) * 3)
      if (progress >= 1) this.calm()
    }
  }

  private still() {
    if (!this.cast) return
    const { bar, label } = this.cast
    this.object.remove(bar.object, label)
    bar.dispose()
    disposeLabel(label)
    this.cast = undefined
  }

  private calm() { this.alert = this.drop(this.alert) }

  /** Take a passing label off the tag. */
  private drop(label?: { readonly sprite: Sprite }) {
    if (label) {
      label.sprite.removeFromParent()
      disposeLabel(label.sprite)
    }
    return undefined
  }
}
