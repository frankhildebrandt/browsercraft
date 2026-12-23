import { ParticlePool, type Particle } from 'slop3.js/animation/particles'
import { ParticleInstances } from 'slop3.js/three/particle-instances'
import { BoxGeometry, Color, InstancedMesh, MeshLambertMaterial } from 'three'
import type { Vec3 } from '../world/grid'
import type { FlightAir } from '../game/glider'

const LIMIT = 128
const CHIP_GRAVITY = 9
interface Chip extends Particle {
  axis: Vec3
  size: number
  color: Color
}

/** How many chips fly how far apart, how long they live at least, and their smallest size and its spread. */
interface Scatter { count: number; spread: number; lifetime: number; size: number; growth: number }

const scatter = (width: number) => (Math.random() - .5) * width
const thermalColor = new Color('#def7dc')
const smokeColor = new Color('#8a8580')

export class Particles {
  private readonly chips = new ParticlePool<Chip>(LIMIT)
  private liftDelay = 0
  /** Share of the island gravity that pulls down the chips of broken blocks. */
  gravity = 1
  readonly object = new InstancedMesh(new BoxGeometry(), new MeshLambertMaterial(), LIMIT)

  private readonly instances = new ParticleInstances(this.object, { spinOffset: .15, shrinkRate: 7 })

  constructor() {
    this.object.frustumCulled = false
  }

  updraft([x, y, z]: Vec3, [dx, , dz]: Vec3, air: FlightAir, dt: number) {
    this.liftDelay -= dt
    if (this.liftDelay > 0 || this.chips.items.length > LIMIT - 3) return
    this.liftDelay = .14
    for (let i = 0; i < 3; i++) {
      const ahead = 6 + Math.random() * 11
      this.chips.add({
        position: [x + dx * ahead + scatter(9), y + scatter(8), z + dz * ahead + scatter(9)],
        velocity: [air.east * .45, 1.3 + air.up * .3, air.south * .45],
        axis: [.35, .21, .37], age: 0, lifetime: 1.3, size: .09 + Math.random() * .06, color: thermalColor, gravity: 0,
      })
    }
  }

  burst(cell: Vec3, face: Vec3, color: string, placed: boolean, impact?: Vec3) {
    const spread = placed ? .45 : impact ? .58 : .82
    const center = impact ?? cell.map((value, axis) => value + .5 + face[axis] * (placed ? .48 : .16)) as Vec3
    this.scatterChips(center, face, color, placed ? { count: 7, spread, lifetime: .21, size: .038, growth: .045 }
      : { count: 19, spread, lifetime: .32, size: .053, growth: .085 })
  }

  /** Knock a few small chips off a block at `impact`. */
  chip(impact: Vec3, face: Vec3, color: string) {
    this.scatterChips(impact, face, color, { count: 4, spread: .16, lifetime: .2, size: .03, growth: .04 })
  }

  private scatterChips(center: Vec3, face: Vec3, color: string, { count, spread, lifetime, size, growth }: Scatter) {
    const base = new Color(color)
    for (let index = 0; index < count; index++) {
      this.chips.add({
        position: center.map((value, axis) => value + scatter(spread) + face[axis] * .04) as Vec3,
        velocity: [scatter(3.8) + face[0] * 1.2, Math.random() * 2.8 + .5, scatter(3.8) + face[2] * 1.2],
        axis: [scatter(15), scatter(15), scatter(15)],
        age: 0,
        lifetime: lifetime + Math.random() * .35,
        size: size + Math.random() * growth,
        color: base.clone().multiplyScalar(.72 + Math.random() * .65),
        gravity: CHIP_GRAVITY * this.gravity,
      })
    }
    this.update(0)
  }

  /** Throw chips of the broken blocks away from a blast at `center`, each `piece` in the colour of its block. */
  debris(center: Vec3, pieces: readonly { cell: Vec3; color: string }[]) {
    for (const { cell, color } of pieces) {
      const offset = cell.map((value, axis) => value + .5 - center[axis]) as Vec3
      const length = Math.max(.5, Math.hypot(...offset))
      const speed = 4 + Math.random() * 5
      this.chips.add({
        position: cell.map(value => value + .5 + scatter(.6)) as Vec3,
        velocity: [offset[0] / length * speed, 3 + Math.random() * 5, offset[2] / length * speed],
        axis: [scatter(14), scatter(14), scatter(14)], age: 0, lifetime: .8 + Math.random() * .8,
        size: .09 + Math.random() * .13, color: new Color(color).multiplyScalar(.7 + Math.random() * .5),
        gravity: CHIP_GRAVITY * this.gravity,
      })
    }
  }

  /** A slowly rising puff of grey smoke over a blast at `center`. */
  smoke(center: Vec3) {
    for (let index = 0; index < 14; index++) {
      this.chips.add({
        position: [center[0] + scatter(2.4), center[1] + Math.random() * 1.6, center[2] + scatter(2.4)],
        velocity: [scatter(1.4), .4 + Math.random() * .9, scatter(1.4)], axis: [scatter(2), scatter(2), scatter(2)],
        age: 0, lifetime: 1.4 + Math.random() * .9, size: .55 + Math.random() * .5, gravity: -.35,
        color: smokeColor.clone().multiplyScalar(.75 + Math.random() * .4),
      })
    }
  }

  update(dt: number) {
    if (!this.chips.items.length) return
    this.chips.update(dt)
    this.instances.update(this.chips.items)
  }

  clear() {
    this.chips.clear()
    this.object.count = 0
    this.liftDelay = 0
  }
}
