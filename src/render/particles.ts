import { BoxGeometry, Color, DynamicDrawUsage, InstancedMesh, MeshLambertMaterial, Object3D } from 'three'
import type { Vec3 } from '../world/grid'
import type { FlightAir } from '../game/glider'

const LIMIT = 128
interface Chip {
  position: Vec3
  velocity: Vec3
  axis: Vec3
  lifetime: number
  age: number
  size: number
  color: Color
  gravity?: number
}

const scatter = (width: number) => (Math.random() - .5) * width
const thermalColor = new Color('#def7dc')
const smokeColor = new Color('#8a8580')

export class Particles {
  private readonly chips: Chip[] = []
  private readonly transform = new Object3D()
  private liftDelay = 0
  readonly object = new InstancedMesh(new BoxGeometry(), new MeshLambertMaterial(), LIMIT)

  constructor() {
    this.object.count = 0
    this.object.frustumCulled = false
    this.object.instanceMatrix.setUsage(DynamicDrawUsage)
  }

  updraft([x, y, z]: Vec3, [dx, , dz]: Vec3, air: FlightAir, dt: number) {
    this.liftDelay -= dt
    if (this.liftDelay > 0 || this.chips.length > LIMIT - 3) return
    this.liftDelay = .14
    for (let i = 0; i < 3; i++) {
      const ahead = 6 + Math.random() * 11
      this.chips.push({
        position: [x + dx * ahead + scatter(9), y + scatter(8), z + dz * ahead + scatter(9)],
        velocity: [air.east * .45, 1.3 + air.up * .3, air.south * .45],
        axis: [.35, .21, .37], age: 0, lifetime: 1.3, size: .09 + Math.random() * .06, color: thermalColor, gravity: 0,
      })
    }
  }

  burst(cell: Vec3, face: Vec3, color: string, placed: boolean, impact?: Vec3) {
    const count = placed ? 7 : 19
    const spread = placed ? .45 : impact ? .58 : .82
    const center = impact ?? cell.map((value, axis) => value + .5 + face[axis] * (placed ? .48 : .16)) as Vec3
    const base = new Color(color)
    for (let index = 0; index < count; index++) {
      this.add({
        position: center.map((value, axis) => value + scatter(spread) + face[axis] * .04) as Vec3,
        velocity: [scatter(3.8) + face[0] * 1.2, Math.random() * 2.8 + .5, scatter(3.8) + face[2] * 1.2],
        axis: [scatter(15), scatter(15), scatter(15)],
        age: 0,
        lifetime: (placed ? .21 : .32) + Math.random() * .35,
        size: (placed ? .038 : .053) + Math.random() * (placed ? .045 : .085),
        color: base.clone().multiplyScalar(.72 + Math.random() * .65),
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
      this.add({
        position: cell.map(value => value + .5 + scatter(.6)) as Vec3,
        velocity: [offset[0] / length * speed, 3 + Math.random() * 5, offset[2] / length * speed],
        axis: [scatter(14), scatter(14), scatter(14)], age: 0, lifetime: .8 + Math.random() * .8,
        size: .09 + Math.random() * .13, color: new Color(color).multiplyScalar(.7 + Math.random() * .5),
      })
    }
  }

  /** A slowly rising puff of grey smoke over a blast at `center`. */
  smoke(center: Vec3) {
    for (let index = 0; index < 14; index++) {
      this.add({
        position: [center[0] + scatter(2.4), center[1] + Math.random() * 1.6, center[2] + scatter(2.4)],
        velocity: [scatter(1.4), .4 + Math.random() * .9, scatter(1.4)], axis: [scatter(2), scatter(2), scatter(2)],
        age: 0, lifetime: 1.4 + Math.random() * .9, size: .55 + Math.random() * .5, gravity: -.35,
        color: smokeColor.clone().multiplyScalar(.75 + Math.random() * .4),
      })
    }
  }

  private add(chip: Chip) {
    if (this.chips.length === LIMIT) this.chips.shift()
    this.chips.push(chip)
  }

  update(dt: number) {
    if (!this.chips.length) return
    for (let index = this.chips.length - 1; index >= 0; index--) {
      const chip = this.chips[index]
      chip.age += dt
      if (chip.age >= chip.lifetime) {
        this.chips.splice(index, 1)
        continue
      }
      chip.velocity[1] -= dt * (chip.gravity ?? 9)
      for (let axis = 0; axis < 3; axis++) chip.position[axis] += chip.velocity[axis] * dt
    }
    const transform = this.transform
    for (const [index, chip] of this.chips.entries()) {
      transform.position.set(...chip.position)
      const [dx, dy, dz] = chip.axis
      const spin = chip.age + .15
      transform.rotation.set(dx * spin, dy * spin, dz * spin)
      transform.scale.setScalar(chip.size * Math.min(1, (chip.lifetime - chip.age) * 7))
      transform.updateMatrix()
      this.object.setMatrixAt(index, transform.matrix)
      this.object.setColorAt(index, chip.color)
    }
    this.object.count = this.chips.length
    this.object.instanceMatrix.needsUpdate = true
    if (this.object.instanceColor) this.object.instanceColor.needsUpdate = true
  }

  clear() {
    this.chips.length = 0
    this.object.count = 0
    this.liftDelay = 0
  }
}
