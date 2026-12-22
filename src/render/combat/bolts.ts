import { Color, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial, SphereGeometry, Vector3 } from 'three'
import type { BufferGeometry } from 'three'
import type { BoltLook } from '../../game/combat/abilities'
import type { Vec3 } from '../../world/grid'
import { schoolLooks } from './ability-looks'
import type { School } from './ability-looks'
import type { Billboards } from './billboards'

/** Blocks a second a shot or spell flies, and the longest time it may take. */
const SPEED: Readonly<Record<BoltLook, number>> = { arrow: 52, stone: 24, fire: 30, frost: 34, storm: 44, ley: 30, venom: 30 }
const LONGEST = .7
const SHORTEST = .08
/** Seconds between two puffs of a trail. */
const TRAIL_STEP = .012
const MOST_PUFFS = 5
const ARROW_LENGTH = .85

interface Bolt {
  readonly object: Group
  readonly look: BoltLook
  readonly school: School
  readonly from: Vector3
  readonly target: () => Vec3
  readonly lift: number
  readonly duration: number
  readonly weight: number
  readonly arrive: (at: Vec3) => void
  age: number
  puff: number
}

/** Seconds a `look` needs over `distance` blocks. */
export const flightSeconds = (look: BoltLook, distance: number) => Math.min(LONGEST, Math.max(SHORTEST, distance / SPEED[look]))

/** Shots and spells on their way. They follow a target that moves, trail light behind them and tell when they arrive. */
export class Bolts {
  readonly object = new Group()
  private readonly flying: Bolt[] = []
  private readonly orb = new SphereGeometry(.11, 12, 8)
  private readonly rock = new IcosahedronGeometry(.22, 0)
  private readonly shaft = new CylinderGeometry(.022, .022, ARROW_LENGTH, 6).rotateX(Math.PI / 2)
  private readonly tip = new ConeGeometry(.05, .16, 5).rotateX(Math.PI / 2).translate(0, 0, ARROW_LENGTH / 2)
  private readonly fletching = new ConeGeometry(.075, .2, 3).rotateX(Math.PI / 2).translate(0, 0, -ARROW_LENGTH / 2)
  private readonly at = new Vector3()
  private readonly next = new Vector3()

  constructor(private readonly glow: Billboards, private readonly dust: Billboards) {}

  /** Send a `look` in the colours of `school` on its way; returns the seconds until it arrives and calls `arrive` then. */
  shoot(look: BoltLook, school: School, from: Vec3, target: () => Vec3, weight: number, lift: number, arrive: (at: Vec3) => void) {
    const start = new Vector3(...from)
    const duration = flightSeconds(look, start.distanceTo(this.at.set(...target())))
    const object = this.build(look, school, weight)
    this.object.add(object)
    const bolt: Bolt = { object, look, school, from: start, target, lift, duration, weight, arrive, age: 0, puff: 0 }
    this.place(bolt)
    this.flying.push(bolt)
    return duration
  }

  update(dt: number) {
    for (let index = this.flying.length - 1; index >= 0; index--) {
      const bolt = this.flying[index]
      bolt.age += dt
      if (bolt.age >= bolt.duration) {
        this.flying.splice(index, 1)
        this.drop(bolt)
        bolt.arrive(bolt.target())
        continue
      }
      this.place(bolt)
      this.trail(bolt, dt)
    }
  }

  clear() { for (const bolt of this.flying.splice(0)) this.drop(bolt) }

  private build(look: BoltLook, school: School, weight: number) {
    const object = new Group()
    const { core, glow } = schoolLooks[school]
    const part = (geometry: BufferGeometry, color: number, bright = 1) =>
      object.add(new Mesh(geometry, new MeshBasicMaterial({ color: new Color(color).multiplyScalar(bright), toneMapped: bright <= 1 })))
    if (look === 'arrow') {
      part(this.shaft, 0x9a7446)
      part(this.tip, school === 'pierce' ? 0xc9d2d8 : core)
      part(this.fletching, school === 'pierce' ? 0xe8e2d2 : glow)
    } else if (look === 'stone') part(this.rock, 0x8d8a83)
    else part(this.orb, core, 2.4)
    object.scale.setScalar(look === 'arrow' ? 1 : .8 + weight * .45)
    return object
  }

  private along({ from, lift }: Bolt, share: number, to: Vec3, out: Vector3) {
    out.set(...to).sub(from).multiplyScalar(share).add(from)
    out.y += lift * 4 * share * (1 - share)
    return out
  }

  private place(bolt: Bolt) {
    const share = bolt.age / bolt.duration, to = bolt.target()
    this.along(bolt, share, to, bolt.object.position)
    bolt.object.lookAt(this.along(bolt, Math.min(1, share + .05), to, this.next))
    if (bolt.look === 'stone') bolt.object.rotateX(bolt.age * 14)
  }

  private trail(bolt: Bolt, dt: number) {
    bolt.puff += dt
    const { x, y, z } = bolt.object.position
    const at: Vec3 = [x, y, z]
    const { core, glow, bits } = schoolLooks[bolt.school]
    const puffs = Math.min(MOST_PUFFS, Math.floor(bolt.puff / TRAIL_STEP))
    bolt.puff %= TRAIL_STEP
    if (!puffs) return
    if (bolt.look === 'stone') return this.dust.spray(at, { count: 1, color: 0x9a9184, size: .3, last: .6, life: .5, spread: .1 })
    if (bolt.look === 'arrow') return this.glow.spray(at, { count: 1, color: glow, bright: .55, size: .12, life: .22, spread: .03 })
    const size = .2 + bolt.weight * .16
    this.glow.spray(at, { count: puffs, color: glow, bright: 1.1, size: size * 1.7, last: .04, life: .34, spread: .07, speed: .5 })
    this.glow.spray(at, { count: 1, color: core, bright: 1.6, size: size * 1.2, life: .1, spread: .03 })
    if (bolt.look === 'fire' && bits) this.dust.spray(at, { count: 1, color: bits, size: .16, last: .4, life: .5, spread: .08, drift: [0, .5, 0] })
    if (bolt.look === 'frost') this.glow.spray(at, { count: 1, color: core, size: .07, life: .6, spread: .15, speed: .8, gravity: 2 })
  }

  private drop({ object }: Bolt) {
    object.removeFromParent()
    for (const child of object.children) ((child as Mesh).material as MeshBasicMaterial).dispose()
  }
}
