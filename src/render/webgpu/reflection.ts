import { WebGPUMirror } from 'slop3.js/three/webgpu-mirror'
import type { Node, Object3D, PerspectiveCamera, Scene, WebGPURenderer } from 'three/webgpu'
import { normalWorldGeometry, positionWorld } from 'three/tsl'
import { mirrorTiming, reflectionSize, waterPlane, WATER_PLANE, type WaterReflection } from '../reflection'

export class WebGpuReflection extends WebGPUMirror {
  private enabled = false

  constructor(private readonly water: WaterReflection) {
    super(waterPlane(), mirrorTiming)
  }

  /** Limit the reflection to upward-facing surfaces at sea level. */
  sample(sky: Node<'vec3'>, ripple: Node<'vec3'>, surface: Node<'vec3'> = positionWorld) {
    const top = normalWorldGeometry.y.greaterThan(.5).and(surface.y.sub(WATER_PLANE).abs().lessThan(.08))
    return this.project(sky, surface, ripple.xz.mul(.12), top)
  }

  resize(enabled: boolean, width: number, height: number, limit = 768) {
    this.enabled = enabled && limit > 0
    if (this.enabled) this.setSize(...reflectionSize(width, height, limit))
    else this.setSize(1, 1)
  }

  override capture(renderer: WebGPURenderer, scene: Scene, camera: PerspectiveCamera, sky: Object3D, now: number,
    canRefresh: boolean, enabled = true) {
    return super.capture(renderer, scene, camera, sky, now, canRefresh,
      this.enabled && enabled && this.water.hasVisibleWater(camera))
  }
}
