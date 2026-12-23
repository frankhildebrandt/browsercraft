import { Vector3 } from 'three'
import type { Camera } from 'three'
import type { CombatScene } from '../../game/combat/combat-control'
import type { AbilityId } from '../../game/combat/abilities'
import type { MobKind } from '../../game/combat/bestiary'
import type { ClassId } from '../../game/combat/classes'
import type { CombatEvent } from '../../game/combat/combat-wire'
import type { FighterRef } from '../../game/combat/fighter'
import type { MobFigure } from '../../game/combat/mob-roster'
import { EYE } from '../../game/player'
import type { Vec3 } from '../../world/grid'
import type { Avatars } from '../avatars'
import type { MobFigures } from '../mobs/mob-figures'
import { abilityLook } from './ability-looks'
import { classOf } from './class-weapons'
import { FightEffects } from './fight-effects'
import { heightOf } from './fighter-body'
import type { FighterBody } from './fighter-body'
import type { ImpactStage } from './impacts'

const FIGURE_HEIGHT = 1.8
const FIGURE_RADIUS = .38
/** Seconds another player keeps the weapons drawn after the last ability. */
const DRAWN_SECONDS = 8

/** A player seen fighting: the class its abilities belong to and until when it keeps its weapons out. */
interface Contender { readonly classId: ClassId; until: number }

/**
 * The fights of an island as they are drawn: the mobs, the players with their weapons and poses, and the effects
 * between them. It decides how every event of a fight looks and how long a shot needs until it is felt.
 */
export class FightScene implements CombatScene {
  readonly effects: FightEffects
  private readonly contenders = new Map<string, Contender>()
  private readonly right = new Vector3()
  private readonly ahead = new Vector3()
  private clock = 0
  private self = ''
  private ownClass?: ClassId

  constructor(private readonly mobs: MobFigures, private readonly avatars: Avatars, private readonly camera: Camera, stage: ImpactStage) {
    this.effects = new FightEffects(fighter => this.body(fighter), stage, () => this.chest())
    mobs.onLeave = id => this.effects.leave(id)
  }

  sync(figures: readonly MobFigure[]) { this.mobs.sync(figures) }
  select(id?: number | null) { this.mobs.select(id) }
  focus(id?: number) { this.mobs.focus(id) }
  seek(prey: ReadonlySet<MobKind>) { this.mobs.seek(prey) }
  top(id: number) { return this.mobs.top(id) }

  /** The class whose weapons the own character has drawn, undefined while it is at peace. */
  get drawn() { return this.ownClass }

  /** Let the own character draw the weapons of class `id`, or put them away. */
  arm(id?: ClassId) { this.ownClass = id === 'wanderer' ? undefined : id }

  /** Show `event`; `self` is the id of the own character. Returns the seconds until a hit or miss is felt. */
  event(event: CombatEvent, self: string): number {
    this.self = self
    if (event[0] === 'hit' || event[0] === 'miss') this.act(event[1], event[3], false)
    else if (event[0] === 'burst') this.act(event[1], event[2], false)
    else if (event[0] === 'cast') this.act(event[1], event[2], true)
    else if (event[0] === 'stop') this.fight(event[1])?.keep()
    else if (event[0] === 'rush') this.act(event[1], 'charge', false)
    const delay = this.effects.event(event)
    this.mobs.event(event, delay)
    return delay
  }

  update(dt: number) {
    this.clock += dt
    if (this.ownClass || this.avatars.figure()?.fight?.armed) this.avatars.figure()?.fight?.arm(this.ownClass)
    for (const [id, { classId, until }] of this.contenders) {
      const over = this.clock >= until
      this.avatars.figure(id)?.fight?.arm(over ? undefined : classId)
      if (over) this.contenders.delete(id)
    }
    this.effects.update(dt, this.camera)
  }

  clear() {
    this.mobs.clear()
    this.effects.clear()
    this.contenders.clear()
    this.ownClass = undefined
  }

  /** Let a player move its body for ability `id`: hold a pose while it `casts`, or carry it out. */
  private act(from: FighterRef, id: AbilityId, casts: boolean) {
    if (typeof from === 'number') return
    const classId = classOf(id)
    if (from !== this.self && classId && classId !== 'wanderer') this.contenders.set(from, { classId, until: this.clock + DRAWN_SECONDS })
    const fight = this.fight(from), look = abilityLook(id)
    if (casts) fight?.keep(look.hold)
    else fight?.play(look.gesture)
  }

  private fight(fighter: FighterRef) {
    if (typeof fighter === 'string') return this.avatars.figure(fighter === this.self ? undefined : fighter)?.fight
  }

  private body(fighter: FighterRef): FighterBody | undefined {
    if (typeof fighter === 'number') return this.mobs.body(fighter)
    const figure = this.avatars.figure(fighter === this.self ? undefined : fighter)
    if (!figure) return fighter === this.self ? this.own() : undefined
    const { position: { x, y, z }, rotation } = figure.node
    const hands = figure.fight?.reach
    return { feet: [x, y, z], height: FIGURE_HEIGHT, radius: FIGURE_RADIUS, yaw: rotation.y - Math.PI, hands: hands?.length ? hands : [[x, y + 1.1, z]] }
  }

  /** Where the own character takes in what it won. */
  private chest(): Vec3 | undefined {
    const body = this.body(this.self)
    return body && heightOf(body, .55)
  }

  /** The own character in the first-person view, where only its hands ahead of the camera are seen. */
  private own(): FighterBody {
    const { x, y, z } = this.camera.position
    this.camera.getWorldDirection(this.ahead)
    this.right.set(-this.ahead.z, 0, this.ahead.x).normalize()
    const hand = (side: number): Vec3 => [x + this.ahead.x * .75 + this.right.x * side, y + this.ahead.y * .75 - .26, z + this.ahead.z * .75 + this.right.z * side]
    return { feet: [x, y - EYE, z], height: FIGURE_HEIGHT, radius: FIGURE_RADIUS, yaw: Math.atan2(-this.ahead.x, -this.ahead.z), hands: [hand(.32), hand(-.3)], inside: true }
  }
}
