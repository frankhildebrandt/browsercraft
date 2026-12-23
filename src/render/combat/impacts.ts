import type { Vec3 } from '../../world/grid'
import type { Flash } from '../blast-flare'
import { schoolLooks } from './ability-looks'
import type { AbilityLook, School } from './ability-looks'
import { Billboards } from './billboards'
import { heightOf } from './fighter-body'
import type { FighterBody } from './fighter-body'
import { Shapes } from './shapes'

/** What the world around a fight does when something lands. */
export interface ImpactStage {
  flash(at: Vec3, flash: Flash): void
  /** The ground trembles at `at` with `strength`, 1 for a heavy blow. */
  tremble(at: Vec3, strength: number): void
}

const DUST = 0xa89a86
const CLAWS = 0xff6a4a
/** Power of the light a hit gives off: magic shines, steel only glints. */
const SHINE = 30
const GLINT = 9
const dull: ReadonlySet<School> = new Set(['blunt', 'blade', 'pierce'])
/** Height above its target a flash from the sky starts at. */
const SKY = 16

/** What is seen where something lands: sparks and light in the colours of its school, and the shapes that belong to it. */
export class Impacts {
  private mirror = false

  constructor(private readonly glow: Billboards, private readonly dust: Billboards, private readonly shapes: Shapes, private readonly stage: ImpactStage) {}

  /** The weapon of a melee attacker cuts from its hand towards `at`; a `beast` leaves the marks of its claws and teeth there. */
  swing(from: FighterBody, at: Vec3, { school, gesture, weight }: AbilityLook, beast: boolean) {
    const [x, y, z] = heightOf(from, .62)
    const yaw = Math.atan2(x - at[0], z - at[2])
    this.mirror = !this.mirror
    if (beast) return this.shapes.claws(at, yaw, .35 + from.radius * .5, CLAWS)
    const heavy = gesture === 'smash', reach = 1.25 + from.radius + weight * .35
    this.shapes.slash([x, y, z], yaw, reach, schoolLooks[school].glow, heavy ? 1.15 : this.mirror ? -.5 : .5, this.mirror)
  }

  /** Something of `look` hits a body at `at`. */
  hit(at: Vec3, { school, weight, gesture, sky }: AbilityLook, critical: boolean) {
    const { core, glow, bits } = schoolLooks[school]
    const force = weight * (critical ? 1.6 : 1)
    if (sky) this.shapes.lightning([at[0] + 1.5, at[1] + SKY, at[2] - 1], at, glow, .22)
    this.glow.spray(at, { count: 1, color: glow, bright: 1.6, size: 1.5 * force, last: .2, life: .18 })
    this.glow.spray(at, { count: 2, color: core, bright: 2, size: .7 * force, last: .1, life: .12, spread: .05 })
    this.glow.spray(at, { count: Math.round(12 * force), color: glow, bright: 1.5, size: .11, life: .42, spread: .1, speed: 7 * Math.sqrt(force), drag: 4, gravity: 6, stretch: 3.4 })
    if (school === 'fire' || school === 'ley' || school === 'venom') {
      this.glow.spray(at, { count: Math.round(12 * force), color: glow, bright: .9, size: .5, last: .05, life: .5, spread: .22, speed: 2.4, drag: 3, drift: [0, 1, 0] })
    }
    if (school === 'frost') this.glow.spray(at, { count: Math.round(10 * force), color: core, size: .13, life: .7, spread: .2, speed: 4, gravity: 9, stretch: 1.8 })
    if (bits) this.dust.spray(at, { count: Math.round(5 * force), color: bits, size: .12, last: .06, life: .5, spread: .1, speed: 4, gravity: 11 })
    if (gesture === 'smash' || gesture === 'bash') this.shapes.shock([at[0], at[1] - .7, at[2]], 1.8 * weight, glow, .35)
    this.stage.flash(at, { color: glow, power: (dull.has(school) ? GLINT : SHINE) * force, reach: 9 })
    if (force > 1.5) this.stage.tremble(at, force * .3)
  }

  /** A spell bursts in the hands of its caster and its power falls to the ground. */
  shatter(at: Vec3, school: School) {
    const { core, glow } = schoolLooks[school]
    this.glow.spray(at, { count: 1, color: core, bright: 1.8, size: 1.6, last: .1, life: .16 })
    this.glow.spray(at, { count: 26, color: glow, bright: 1.4, size: .15, last: .03, life: .8, spread: .2, speed: 5, gravity: 10, drag: 1.4, stretch: 2.2 })
    this.stage.flash(at, { color: glow, power: 22, reach: 8 })
  }

  /** A figure charges past `at`: dust under its feet and a streak of light behind it. */
  trail([x, y, z]: Vec3, height: number) {
    this.dust.spray([x, y + .15, z], { count: 2, color: DUST, size: .4, last: 1, life: .7, spread: .25, speed: .8 })
    this.glow.spray([x, y + height * .5, z], { count: 3, color: schoolLooks.guard.glow, bright: .8, size: .4, last: .06, life: .32, spread: .35 })
  }

  /** Something flew past or slid off. */
  miss(at: Vec3) { this.dust.spray(at, { count: 3, color: 0xcfd6d2, size: .2, last: .5, life: .4, spread: .2, speed: 1 }) }

  /** The area ability `look` lands on the ground around `center`. */
  area(center: Vec3, radius: number, { school, area, weight }: AbilityLook) {
    const { core, glow } = schoolLooks[school]
    const [x, y, z] = center
    const low: Vec3 = [x, y + .3, z]
    this.stage.flash([x, y + 1.2, z], { color: glow, power: 26 * radius * weight, reach: radius * 2.4 })
    if (area === 'whirl') return this.shapes.whirl([x, y + .95, z], radius, glow)
    if (area === 'arrows') {
      this.shapes.arrows(center, radius, core, 34)
      return this.dust.spray(low, { count: 16, color: DUST, size: .4, last: .9, life: 1, spread: radius * .6, speed: 1 })
    }
    this.shapes.shock(center, radius * 1.08, glow)
    if (area === 'nova') {
      this.shapes.shock(center, radius * .7, core, .34)
      return this.glow.spray([x, y + .9, z], { count: 56, color: glow, bright: 1.4, size: .3, last: .04, life: .7, spread: .2, speed: radius * 3, drag: 2.6, stretch: 2 })
    }
    if (area === 'swarm') {
      return this.glow.spray([x, y + .7, z], { count: 60, color: glow, bright: .8, size: .22, last: .1, life: 1.5, spread: radius * .6, speed: 2.2, gravity: -.5, drag: .8 })
    }
    if (area === 'shards') {
      this.shapes.shards(center, radius * .9, glow, Math.round(radius * 5))
      return this.dust.spray(low, { count: 22, color: 0xdcf3ff, size: .5, last: 1.2, life: 1.1, spread: radius * .6, speed: 1.4 })
    }
    if (area === 'flames') {
      this.stage.tremble(center, .5)
      return this.glow.spray(low, { count: 60, color: glow, bright: 1.2, size: .85, last: .1, life: .9, spread: radius * .6, speed: 1.5, drift: [0, 3, 0], drag: 1 })
    }
    if (area === 'wave') {
      this.glow.spray(low, { count: 50, color: 0x86d8ff, bright: .8, size: .3, last: .1, life: .9, spread: radius * .5, speed: 5, drift: [0, 4, 0], gravity: 9 })
      return this.stage.tremble(center, .4)
    }
    this.dust.spray(low, { count: 40, color: DUST, size: .55, last: 1.5, life: 1.1, spread: radius * .55, speed: 3.2, drag: 2 })
    this.dust.spray(low, { count: 24, color: 0x6e6254, size: .28, last: .12, life: .9, spread: radius * .5, speed: 4, drift: [0, 5, 0], gravity: 14 })
    this.stage.tremble(center, 1)
  }

  /** Healing reaches a body: light closes around it and drops of light rise. */
  mend({ feet, height, radius }: FighterBody, strong: boolean) {
    const { core, glow } = schoolLooks.life
    const [x, y, z] = feet
    this.shapes.embrace(feet, radius + .45, height, glow)
    this.glow.spray([x, y + height * .35, z], { count: strong ? 34 : 9, color: glow, bright: 1.2, size: .2, last: .05, life: 1, spread: .45, drift: [0, 1.6, 0], speed: .4 })
    if (!strong) return
    this.shapes.pillar(feet, radius + .5, height * 1.7, core)
    this.stage.flash([x, y + 1, z], { color: glow, power: 34, reach: 9 })
  }

  /** An effect takes hold of a body. */
  bind({ feet, height, radius }: FighterBody, school: School) { this.shapes.embrace(feet, radius + .4, height, schoolLooks[school].glow) }

  /** A body gives way: dust under it, and what kept it going drifts up. */
  fall({ feet: [x, y, z], height, radius }: FighterBody) {
    this.dust.spray([x, y + .2, z], { count: Math.round(10 + radius * 8), color: DUST, size: .35 + radius * .2, last: 1, life: .9, spread: radius, speed: 1.6 })
    this.glow.spray([x, y + height * .4, z], { count: 16, color: 0xbfe6ff, bright: .8, size: .16, last: .04, life: 1.7, spread: radius, drift: [0, .9, 0], speed: .3 })
  }

  /** A character reaches a new level. */
  rise({ feet, height }: FighterBody) {
    const { core, glow } = schoolLooks.guard
    const [x, y, z] = feet
    this.shapes.pillar(feet, 1.1, 7, glow, 1.8)
    this.shapes.pillar(feet, .6, 9, core, 1.4)
    this.shapes.shock(feet, 4.5, glow, .8)
    this.glow.spray([x, y + height * .4, z], { count: 70, color: glow, bright: 1.5, size: .2, last: .04, life: 1.8, spread: .7, drift: [0, 2.6, 0], speed: 1.2 })
    this.stage.flash([x, y + 1.5, z], { color: glow, power: 140, reach: 18 })
  }
}
