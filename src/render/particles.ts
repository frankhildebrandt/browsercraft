import { BufferAttribute, BufferGeometry, Color, Points, PointsMaterial } from 'three'
import type { Vec3 } from '../world/grid'

const LIMIT = 128
interface Spark { position: Vec3; velocity: Vec3; time: number; color: Color }

export class Particles {
  private readonly positions = new Float32Array(LIMIT * 3)
  private readonly colors = new Float32Array(LIMIT * 3)
  private readonly geometry = new BufferGeometry()
  private readonly sparks: Spark[] = []
  readonly object = new Points(this.geometry, new PointsMaterial({ size: .085, vertexColors: true }))

  constructor() {
    this.geometry.setAttribute('position', new BufferAttribute(this.positions, 3))
    this.geometry.setAttribute('color', new BufferAttribute(this.colors, 3))
    this.geometry.setDrawRange(0, 0)
    this.object.frustumCulled = false
  }

  burst(cell: Vec3, face: Vec3, color: string, placed: boolean) {
    const count = placed ? 7 : 16
    for (let index = 0; index < count; index++) {
      if (this.sparks.length === LIMIT) this.sparks.shift()
      this.sparks.push({
        position: cell.map((value, axis) => value + .5 + face[axis] * .54 + (Math.random() - .5) * .55) as Vec3,
        velocity: [(Math.random() - .5) * 2.7, Math.random() * 2.5 + .5, (Math.random() - .5) * 2.7],
        time: Math.random() * .3 + .23,
        color: new Color(color).multiplyScalar(.72 + Math.random() * .45),
      })
    }
  }

  update(dt: number) {
    if (!this.sparks.length && this.geometry.drawRange.count === 0) return
    for (let index = this.sparks.length - 1; index >= 0; index--) {
      const spark = this.sparks[index]
      spark.time -= dt
      if (spark.time <= 0) {
        this.sparks.splice(index, 1)
        continue
      }
      spark.velocity[1] -= dt * 9
      for (let axis = 0; axis < 3; axis++) spark.position[axis] += spark.velocity[axis] * dt
    }
    for (const [index, spark] of this.sparks.entries()) {
      this.positions.set(spark.position, index * 3)
      spark.color.toArray(this.colors, index * 3)
    }
    this.geometry.setDrawRange(0, this.sparks.length)
    this.geometry.attributes.position.needsUpdate = true
    this.geometry.attributes.color.needsUpdate = true
  }

  clear() {
    this.sparks.length = 0
    this.geometry.setDrawRange(0, 0)
  }
}
