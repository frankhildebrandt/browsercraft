import { captureSize } from 'slop3.js/three/capture'
import { WebGLMirror } from 'slop3.js/three/webgl-mirror'
import { Frustum, Matrix4, Plane, Vector3 } from 'three'
import type { Mesh, Object3D, PerspectiveCamera, Scene, WebGLRenderer } from 'three'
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
export const mirrorTiming = { moving: 1 / 20, still: 1 / 8, maxWait: 1 / 4 } as const

/** Fit the planar mirror to the viewport and the profile's 16:9 pixel budget. */
export function reflectionSize(width: number, height: number, limit: number): [number, number] {
  if (limit <= 0) return [1, 1]
  return captureSize(Math.max(1, width), Math.max(1, height), {
    width: limit, height: limit * 9 / 16, scale: Math.min(.66, limit / 1536),
  })
}

/** Both renderers reflect around the same water surface. Layer zero excludes water and overlays. */
export function waterPlane() {
  return new Plane(new Vector3(0, 1, 0), -WATER_PLANE)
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

export class WaterReflection extends WebGLMirror {
  private readonly view = new Matrix4()
  private readonly frustum = new Frustum()
  private readonly water = new Set<Mesh>()

  constructor() { super(waterPlane(), mirrorTiming) }

  add(mesh: Mesh) { this.water.add(mesh) }
  remove(mesh: Mesh) { this.water.delete(mesh) }

  resize(enabled: boolean, width: number, height: number, limit = 768) {
    if (enabled && limit > 0) this.setSize(...reflectionSize(width, height, limit))
    else this.dispose()
  }

  override capture(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, sky: Object3D, now: number, canRefresh: boolean) {
    return this.hasVisibleWater(camera) ? super.capture(renderer, scene, camera, sky, now, canRefresh) : null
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
