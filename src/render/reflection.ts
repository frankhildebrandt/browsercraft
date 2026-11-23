import {
  Frustum, Matrix4, PerspectiveCamera, Plane, Vector3, WebGLRenderTarget,
} from 'three'
import type { Mesh, Object3D, Scene, WebGLRenderer } from 'three'
import { WATER_SURFACE_OFFSET } from '../world/water-level'
import { WATERLINE } from '../world/ocean'

export const WATER_LAYER = 1
export const OVERLAY_LAYER = 2
export const WATER_PLANE = WATERLINE + WATER_SURFACE_OFFSET

const BIAS = new Matrix4().set(
  .5, 0, 0, .5,
  0, .5, 0, .5,
  0, 0, 1, 0,
  0, 0, 0, 1,
)

export class WaterReflection {
  private readonly camera = new PerspectiveCamera()
  private readonly view = new Matrix4()
  private readonly frustum = new Frustum()
  private readonly direction = new Vector3()
  private readonly clip = [new Plane(new Vector3(0, 1, 0), -WATER_PLANE + .01)]
  private readonly water = new Set<Mesh>()
  private target?: WebGLRenderTarget
  private updated = -Infinity
  readonly matrix = new Matrix4()

  add(mesh: Mesh) { this.water.add(mesh) }
  remove(mesh: Mesh) { this.water.delete(mesh) }
  invalidate() { this.updated = -Infinity }

  resize(enabled: boolean, width: number, height: number) {
    if (!enabled) {
      this.target?.dispose()
      this.target = undefined
      return
    }
    const scale = Math.min(.5, 768 / width, 432 / height)
    const w = Math.max(1, Math.floor(width * scale))
    const h = Math.max(1, Math.floor(height * scale))
    if (this.target?.width === w && this.target.height === h) return
    if (this.target) this.target.setSize(w, h)
    else this.target = new WebGLRenderTarget(w, h)
    this.invalidate()
  }

  /** Render one clipped mirror view for all visible water chunks, up to 30 times per second. */
  capture(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, sky: Object3D, now: number) {
    const target = this.target
    if (!target || !this.water.size || camera.position.y <= WATER_PLANE + .02) return null
    this.view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    this.frustum.setFromProjectionMatrix(this.view)
    if (!this.hasVisibleWater()) return null
    if (now - this.updated < 1 / 30) return target.texture

    const mirror = this.camera
    mirror.position.copy(camera.position)
    mirror.position.y = 2 * WATER_PLANE - mirror.position.y
    camera.getWorldDirection(this.direction)
    this.direction.y *= -1
    mirror.up.set(0, 1, 0).applyQuaternion(camera.quaternion)
    mirror.up.y *= -1
    mirror.lookAt(this.direction.add(mirror.position))
    mirror.projectionMatrix.copy(camera.projectionMatrix)
    mirror.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
    mirror.updateMatrixWorld()
    this.matrix.copy(BIAS).multiply(mirror.projectionMatrix).multiply(mirror.matrixWorldInverse)

    const previousTarget = renderer.getRenderTarget()
    const previousClipping = renderer.clippingPlanes
    try {
      sky.position.copy(mirror.position)
      renderer.clippingPlanes = this.clip
      renderer.setRenderTarget(target)
      renderer.render(scene, mirror)
      this.updated = now
    } finally {
      renderer.setRenderTarget(previousTarget)
      renderer.clippingPlanes = previousClipping
      sky.position.copy(camera.position)
    }
    return target.texture
  }

  private hasVisibleWater() {
    for (const mesh of this.water) if (mesh.visible && this.frustum.intersectsObject(mesh)) return true
    return false
  }
}
