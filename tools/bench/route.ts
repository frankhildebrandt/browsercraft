import type { Vec3 } from '../../src/world/grid'
import type { SceneView } from '../scenes/scene'

export interface RouteFrame { view: SceneView; eye: Vec3; target: Vec3 }

function mix(a: Vec3, b: Vec3, t: number): Vec3 {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}

/**
 * Spread the frames evenly over the legs between consecutive views. Each frame keeps the weather, time and
 * graphics of the view its leg starts from; a single view yields a still camera.
 */
export function routeFrames(views: readonly SceneView[], frames: number): RouteFrame[] {
  const legs = views.length - 1
  return Array.from({ length: frames }, (_, index) => {
    if (legs === 0) return { view: views[0], eye: views[0].eye, target: views[0].target }
    const progress = frames > 1 ? index / (frames - 1) * legs : 0
    const leg = Math.min(Math.floor(progress), legs - 1)
    const from = views[leg], to = views[leg + 1], t = progress - leg
    return { view: from, eye: mix(from.eye, to.eye, t), target: mix(from.target, to.target, t) }
  })
}
