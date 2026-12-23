import { Group } from 'three'
import type { Camera } from 'three'
import { ability, aura } from '../../game/combat/abilities'
import type { AbilityDefinition, AbilityId, AuraId } from '../../game/combat/abilities'
import { HIT_CRITICAL } from '../../game/combat/combat-wire'
import type { CombatEvent } from '../../game/combat/combat-wire'
import type { FighterRef } from '../../game/combat/fighter'
import type { Vec3 } from '../../world/grid'
import { abilityLook, schoolLooks } from './ability-looks'
import type { School } from './ability-looks'
import { AuraEffects } from './aura-effects'
import { auraSchool } from './aura-looks'
import { Billboards } from './billboards'
import { Bolts } from './bolts'
import { heightOf } from './fighter-body'
import type { BodyOf, FighterBody } from './fighter-body'
import { Impacts } from './impacts'
import type { ImpactStage } from './impacts'
import { Shapes } from './shapes'
import { Spoils } from './spoils'
import { Telegraphs } from './telegraphs'

const GLOWING_MOTES = 900
const DULL_MOTES = 260
/** Puffs a second that gather around a caster. */
const CHARGE_RATE = 46
/** Height from which something thrown at an area comes down. */
const LOB = 2.6
const RUN_SECONDS = .7
/** Size of the light in the hands in the first-person view, compared to that of a figure seen from outside. */
const INSIDE_GLOW = .4

/** Power that gathers around a caster until its spell is ready. */
interface Charge { readonly school: School; readonly until: number; readonly total: number; puff: number }

/** Everything that glows, flies and bursts in the fights around the player. */
export class FightEffects {
  readonly object = new Group()
  private readonly glow = new Billboards(GLOWING_MOTES, true)
  private readonly dust = new Billboards(DULL_MOTES, false)
  private readonly shapes = new Shapes()
  private readonly telegraphs = new Telegraphs()
  private readonly bolts = new Bolts(this.glow, this.dust)
  private readonly auras: AuraEffects
  private readonly impacts: Impacts
  private readonly spoils: Spoils
  /** Where the last body fell, for what it leaves behind. */
  private fallen?: Vec3
  private readonly charges = new Map<FighterRef, Charge>()
  /** Until when each charging fighter leaves a trail. */
  private readonly runners = new Map<FighterRef, number>()
  private clock = 0

  /** `winner` is where the own character is, which the coins of a won fight fly to. */
  constructor(private readonly bodyOf: BodyOf, stage: ImpactStage, winner: () => Vec3 | undefined) {
    this.spoils = new Spoils(this.glow, winner)
    this.auras = new AuraEffects(this.glow, this.dust, bodyOf)
    this.impacts = new Impacts(this.glow, this.dust, this.shapes, stage)
    this.object.name = 'Kampfeffekte'
    this.object.add(this.telegraphs.object, this.auras.object, this.shapes.object, this.bolts.object, this.spoils.object, this.dust.object, this.glow.object)
  }

  /** Show what `event` looks like. Returns the seconds until a hit or miss arrives, 0 when it is felt at once. */
  event(event: CombatEvent): number {
    switch (event[0]) {
      case 'hit': return this.strike(event[1], event[2], event[3], Boolean(event[5] & HIT_CRITICAL))
      case 'miss': return this.strike(event[1], event[2], event[3], false, true)
      case 'cast': this.begin(event[1], event[2], event[3], event[5]); break
      case 'burst': this.burst(event[1], event[2], event[3]); break
      case 'stop': this.falter(event[1], event[2] !== undefined); break
      case 'aura': this.afflict(event[1], event[2]); break
      case 'mend': this.with(event[1], body => this.impacts.mend(body, event[2] >= 20)); break
      case 'level': this.with(event[1], body => this.impacts.rise(body)); break
      case 'rush': this.runners.set(event[1], this.clock + RUN_SECONDS); break
      case 'evade': this.leave(event[1]); break
      case 'die':
        this.with(event[1], body => {
          this.impacts.fall(body)
          this.fallen = heightOf(body, .4)
        })
        this.leave(event[1])
        break
      case 'reward': if (this.fallen) this.spoils.spill(this.fallen, event[2])
    }
    return 0
  }

  /** Forget everything about a fighter that is no longer there. */
  leave(fighter: FighterRef) {
    this.end(fighter)
    this.auras.strip(fighter)
  }

  update(dt: number, camera: Camera) {
    this.clock += dt
    for (const [fighter, charge] of this.charges) this.gather(fighter, charge, dt)
    this.run()
    this.telegraphs.update(dt)
    this.auras.update(dt)
    this.bolts.update(dt)
    this.spoils.update(dt)
    this.shapes.update(dt)
    this.dust.update(dt, camera)
    this.glow.update(dt, camera)
  }

  clear() {
    this.charges.clear()
    this.runners.clear()
    this.fallen = undefined
    for (const part of [this.telegraphs, this.auras, this.bolts, this.spoils, this.shapes, this.dust, this.glow]) part.clear()
  }

  private run() {
    for (const [fighter, until] of this.runners) {
      if (this.clock >= until) this.runners.delete(fighter)
      else this.with(fighter, ({ feet, height }) => this.impacts.trail(feet, height))
    }
  }

  private with(fighter: FighterRef, show: (body: FighterBody) => void) {
    const body = this.bodyOf(fighter)
    if (body) show(body)
  }

  private strike(from: FighterRef, to: FighterRef, id: AbilityId, critical: boolean, missed = false): number {
    const definition: AbilityDefinition = ability(id), look = abilityLook(id)
    const attacker = this.bodyOf(from), victim = this.bodyOf(to)
    if (!victim) return 0
    let last = heightOf(victim)
    /** The middle of the victim, or where it was last seen. */
    const target = () => {
      const body = this.bodyOf(to)
      if (body) last = heightOf(body)
      return last
    }
    const land = (at: Vec3) => { if (missed) this.impacts.miss(at); else this.impacts.hit(at, look, critical) }
    if (!definition.radius) this.end(from)
    if (attacker && definition.bolt && !definition.radius && !look.sky) {
      return this.bolts.shoot(definition.bolt, look.school, attacker.hands[0], target, look.weight, definition.bolt === 'stone' ? .8 : .06, land)
    }
    if (attacker && definition.delivery === 'melee' && !definition.radius) this.impacts.swing(attacker, last, look, typeof from === 'number')
    land(last)
    return 0
  }

  private begin(from: FighterRef, id: AbilityId, seconds: number, center: Vec3 | null) {
    const { radius }: AbilityDefinition = ability(id)
    this.charges.set(from, { school: abilityLook(id).school, until: this.clock + seconds, total: seconds, puff: 0 })
    if (center && radius && typeof from === 'number') this.telegraphs.announce(from, center, radius, seconds)
  }

  /** The cast of `from` ends early; one that was `broken` off bursts. */
  private falter(from: FighterRef, broken: boolean) {
    const charge = this.charges.get(from)
    if (broken && charge) this.with(from, body => this.impacts.shatter(heightOf(body, .7), charge.school))
    this.end(from)
  }

  private end(from: FighterRef) {
    this.charges.delete(from)
    this.telegraphs.withdraw(from)
  }

  private burst(from: FighterRef, id: AbilityId, center: Vec3) {
    this.end(from)
    const definition: AbilityDefinition = ability(id), look = abilityLook(id), radius = definition.radius ?? 3
    const caster = this.bodyOf(from)
    const land = () => this.impacts.area(center, radius, look)
    if (caster && definition.bolt && definition.center === 'target') this.bolts.shoot(definition.bolt, look.school, caster.hands[0], () => center, 2.4, LOB, land)
    else land()
  }

  private afflict(to: FighterRef, id: AuraId) {
    this.auras.add(to, id)
    if (!aura(id).harmful) this.with(to, body => this.impacts.bind(body, auraSchool(id)))
  }

  /** Let light flow into the hands of a caster, faster the closer its spell is. */
  private gather(fighter: FighterRef, charge: Charge, dt: number) {
    const body = this.bodyOf(fighter)
    if (!body || this.clock > charge.until + .4) return void this.charges.delete(fighter)
    const progress = 1 - Math.max(0, charge.until - this.clock) / Math.max(.05, charge.total)
    charge.puff += dt * CHARGE_RATE * (.5 + progress)
    const { core, glow } = schoolLooks[charge.school], size = body.inside ? INSIDE_GLOW : 1
    for (; charge.puff >= 1; charge.puff--) {
      for (const hand of body.hands) {
        const turn = Math.random() * Math.PI * 2, reach = .5 + Math.random() * .35, rise = (Math.random() - .5) * .7
        const from: Vec3 = [hand[0] + Math.cos(turn) * reach, hand[1] + rise, hand[2] + Math.sin(turn) * reach]
        this.glow.spray(from, { count: 1, color: glow, bright: 1.1, size: .13 * size, last: .03, life: .34,
          drift: [(hand[0] - from[0]) * 3.4, (hand[1] - from[1]) * 3.4, (hand[2] - from[2]) * 3.4] })
      }
    }
    for (const hand of body.hands) this.glow.spray(hand, { count: 1, color: Math.random() < .4 ? core : glow, bright: 1.2, size: (.2 + progress * .34) * size, life: .09, spread: .03 })
  }
}
