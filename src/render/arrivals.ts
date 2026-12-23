import type { Object3D } from 'three'
import type { ShaderGate } from './shader-gate'

/** Keeps figures that enter the scene during play hidden until their shaders are linked, so none of them stalls a frame. */
export class Arrivals {
  private readonly waiting = new Set<Object3D>()

  constructor(private readonly shaders: Pick<ShaderGate, 'open'>) {}

  add(object: Object3D) {
    object.visible = false
    this.waiting.add(object)
  }

  /** Show the waiting figures once everything in the scene can be drawn. Call it before each frame. */
  reveal() {
    if (!this.waiting.size || !this.shaders.open()) return
    for (const object of this.waiting) object.visible = true
    this.waiting.clear()
  }
}
