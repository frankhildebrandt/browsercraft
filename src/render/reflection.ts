import {
  Frustum, Matrix4, Plane, Quaternion, Vector3, WebGLRenderTarget,
} from 'three'
import type { Mesh, Object3D, PerspectiveCamera, Scene, WebGLRenderer } from 'three'
import { PlanarReflection } from 'slop3.js/three/planar-reflection'
import { SIZE } from '../world/grid'
import { OCEAN_SURFACE } from '../world/ocean'

export const WATER_LAYER = 1
export const OVERLAY_LAYER = 2
/**
 * Geometry the mirror pass skips: sections its clip plane would discard and grass blades, which add many
 * triangles but no visible detail at mirror resolution. The main and shadow cameras still draw it.
 */
export const UNMIRRORED_LAYER = 3
export const WATER_PLANE = OCEAN_SURFACE
const MOVING_INTERVAL = 1 / 20
const STILL_INTERVAL = 1 / 8
const MAX_WAIT = 1 / 4

const BIAS = new Matrix4().set(
  .5, 0, 0, .5,
  0, .5, 0, .5,
  0, 0, 1, 0,
  0, 0, 0, 1,
)

/** Fit the planar mirror to the viewport and the profile's 16:9 pixel budget. */
export function reflectionSize(width: number, height: number, limit: number): [number, number] {
  const scale = Math.min(.66, limit / 1536, limit / width, limit * 9 / (16 * height))
  return [Math.max(1, Math.floor(width * scale)), Math.max(1, Math.floor(height * scale))]
}

/** Defer the mirror on shadow frames unless the last capture is already a quarter second old. */
export function reflectionDue(camera: PerspectiveCamera, lastEye: Vector3, lastLook: Quaternion, age: number,
  lastRenderCost: number, canRefresh: boolean) {
  const moved = lastEye.distanceToSquared(camera.position) > .15 ** 2 || Math.abs(lastLook.dot(camera.quaternion)) < .99999
  const interval = Math.max(moved ? MOVING_INTERVAL : STILL_INTERVAL, Math.min(MAX_WAIT, lastRenderCost * .007))
  return (canRefresh || age >= MAX_WAIT) && age >= interval
}

/** Both renderers reflect around the same water surface. Layer zero excludes water and overlays. */
export function waterMirror() {
  return new PlanarReflection(new Plane(new Vector3(0, 1, 0), -WATER_PLANE))
}

/**
 * Move every default-layer object of a detail section that lies wholly below the mirror plane to
 * UNMIRRORED_LAYER, so the mirror pass neither culls nor submits geometry its clip plane would discard.
 */
export function hideBelowMirror(section: Object3D) {
  if (section.position.y + SIZE > WATER_PLANE) return
  section.traverse(object => {
    if (object !== section && object.layers.mask === 1) object.layers.set(UNMIRRORED_LAYER)
  })
}

export class WaterReflection {
  private readonly reflection = waterMirror()
  private readonly view = new Matrix4()
  private readonly frustum = new Frustum()
  private readonly lastEye = new Vector3()
  private readonly lastLook = new Quaternion()
  private readonly clip = [new Plane(new Vector3(0, 1, 0), -WATER_PLANE + .01)]
  private readonly water = new Set<Mesh>()
  private target?: WebGLRenderTarget
  private updated = -Infinity
  private lastRenderCost = 0
  readonly matrix = new Matrix4()
  /** Draw calls and triangles of the most recent mirror refresh. */
  readonly drawn = { calls: 0, triangles: 0 }

  add(mesh: Mesh) { this.water.add(mesh) }
  remove(mesh: Mesh) { this.water.delete(mesh) }
  invalidate() { this.updated = -Infinity }

  resize(enabled: boolean, width: number, height: number, limit = 768) {
    if (!enabled || !limit) {
      this.target?.dispose()
      this.target = undefined
      this.lastRenderCost = 0
      return
    }
    const [w, h] = reflectionSize(width, height, limit)
    if (this.target?.width === w && this.target.height === h) return
    if (this.target) this.target.setSize(w, h)
    else this.target = new WebGLRenderTarget(w, h)
    this.invalidate()
  }

  /**
   * Compile `scene` as the mirror pass draws it: into the mirror target, with the mirror camera's layers and the
   * water clip plane, all of which select their own shader variants. Resolves at once while mirroring is off.
   */
  warm(renderer: WebGLRenderer, scene: Scene): Promise<unknown> {
    if (!this.target) return Promise.resolve()
    const previousTarget = renderer.getRenderTarget()
    const previousClipping = renderer.clippingPlanes
    try {
      renderer.clippingPlanes = this.clip
      renderer.setRenderTarget(this.target)
      return renderer.compileAsync(scene, this.reflection.camera)
    } finally {
      renderer.setRenderTarget(previousTarget)
      renderer.clippingPlanes = previousClipping
    }
  }

  /** Share a mirror view across water and reuse it on frames that update shadows. */
  capture(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, sky: Object3D, now: number, canRefresh: boolean) {
    const target = this.target
    if (!target || !this.hasVisibleWater(camera)) return null
    if (!reflectionDue(camera, this.lastEye, this.lastLook, now - this.updated, this.lastRenderCost, canRefresh)) {
      return { texture: target.texture, refreshed: false }
    }

    const mirror = this.reflection.update(camera)
    this.matrix.copy(BIAS).multiply(mirror.projectionMatrix).multiply(mirror.matrixWorldInverse)

    const previousTarget = renderer.getRenderTarget()
    const previousClipping = renderer.clippingPlanes
    try {
      sky.position.copy(mirror.position)
      renderer.clippingPlanes = this.clip
      renderer.setRenderTarget(target)
      const start = performance.now()
      renderer.render(scene, mirror)
      this.lastRenderCost = performance.now() - start
      this.drawn.calls = renderer.info.render.calls
      this.drawn.triangles = renderer.info.render.triangles
      this.updated = now
      this.lastEye.copy(camera.position)
      this.lastLook.copy(camera.quaternion)
    } finally {
      renderer.setRenderTarget(previousTarget)
      renderer.clippingPlanes = previousClipping
      sky.position.copy(camera.position)
    }
    return { texture: target.texture, refreshed: true }
  }

  /** Both backends share the same water surfaces, including those streamed in after an engine switch. */
  hasVisibleWater(camera: PerspectiveCamera) {
    if (!this.water.size || camera.position.y <= WATER_PLANE + .02) return false
    this.view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    this.frustum.setFromProjectionMatrix(this.view, camera.coordinateSystem)
    for (const mesh of this.water) if (mesh.visible && mesh.parent?.visible && this.frustum.intersectsObject(mesh)) return true
    return false
  }
}
