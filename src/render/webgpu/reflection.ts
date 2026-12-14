import {
  HalfFloatType, LinearSRGBColorSpace, Matrix4, Quaternion, RenderTarget, Vector3,
} from 'three/webgpu'
import type { Node, Object3D, PerspectiveCamera, Scene, WebGPURenderer } from 'three/webgpu'
import { mix, normalWorldGeometry, positionWorld, renderGroup, smoothstep, texture, uniform, vec2, vec4 } from 'three/tsl'
import { reflectionDue, reflectionSize, waterMirror, WATER_PLANE, type WaterReflection } from '../reflection'

/** Match Three's linear HDR framebuffer so switching between mirror and world reuses the same pipelines. */
export class WebGpuReflection {
  private readonly target = new RenderTarget(1, 1, { type: HalfFloatType, colorSpace: LinearSRGBColorSpace })
  private readonly reflection = waterMirror()
  private readonly projection = uniform(new Matrix4()).setGroup(renderGroup)
  private readonly visible = uniform(0).setGroup(renderGroup)
  private readonly lastEye = new Vector3()
  private readonly lastLook = new Quaternion()
  private readonly skyPosition = new Vector3()
  private updated = -Infinity
  private lastRenderCost = 0
  private enabled = false
  readonly drawn = { calls: 0, triangles: 0 }

  constructor(private readonly water: WaterReflection) {}

  /** Project the last capture into top-left texture coordinates. Only sea-level surfaces use it, fading at the edges. */
  sample(sky: Node<'vec3'>, ripple: Node<'vec3'>, surface: Node<'vec3'> = positionWorld) {
    const clip = this.projection.mul(vec4(surface, 1)).toVarying()
    const uv = clip.xy.div(clip.w.max(.001)).mul(vec2(.5, -.5)).add(.5).add(ripple.xz.mul(.12))
    const edge = uv.min(uv.oneMinus())
    const weight = smoothstep(0, .075, edge.x.min(edge.y)).mul(this.visible)
    const top = normalWorldGeometry.y.greaterThan(.5).and(surface.y.sub(WATER_PLANE).abs().lessThan(.08))
    return mix(sky, texture(this.target.texture, uv.clamp()).rgb, top.and(clip.w.greaterThan(0)).select(weight, 0))
  }

  /** Refresh the texture binding even when switching off leaves no capture to initialize the smaller target. */
  resize(enabled: boolean, width: number, height: number, limit = 768) {
    this.enabled = enabled && limit > 0
    const [w, h] = this.enabled ? reflectionSize(width, height, limit) : [1, 1]
    if (this.target.width === w && this.target.height === h) return
    this.target.setSize(w, h)
    this.target.texture.needsUpdate = true
    this.invalidate()
  }

  invalidate() {
    this.visible.value = 0
    this.updated = -Infinity
  }

  /** Return true only when the mirror actually drew this frame. Layer zero excludes water, grass and overlays. */
  capture(renderer: WebGPURenderer, scene: Scene, camera: PerspectiveCamera, sky: Object3D, now: number,
    canRefresh: boolean, enabled = true) {
    if (!this.enabled || !enabled || !this.water.hasVisibleWater(camera)) {
      this.invalidate()
      return false
    }
    if (!reflectionDue(camera, this.lastEye, this.lastLook, now - this.updated, this.lastRenderCost, canRefresh)) return false
    const mirror = this.reflection.update(camera)
    if (!this.reflection.clipWebGPU(.01)) {
      this.invalidate()
      return false
    }
    const previous = renderer.getRenderTarget()
    this.skyPosition.copy(sky.position)
    const { drawCalls, triangles } = renderer.info.render
    try {
      sky.position.copy(mirror.position)
      renderer.setRenderTarget(this.target)
      const start = performance.now()
      renderer.render(scene, mirror)
      this.lastRenderCost = performance.now() - start
    } finally {
      renderer.setRenderTarget(previous)
      sky.position.copy(this.skyPosition)
    }
    this.drawn.calls = renderer.info.render.drawCalls - drawCalls
    this.drawn.triangles = renderer.info.render.triangles - triangles
    this.projection.value.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
    this.visible.value = 1
    this.updated = now
    this.lastEye.copy(camera.position)
    this.lastLook.copy(camera.quaternion)
    return true
  }

  dispose() {
    this.target.dispose()
    this.target.texture.dispose()
  }
}
