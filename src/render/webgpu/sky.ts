import { BackSide, MeshBasicNodeMaterial } from 'three/webgpu'
import type { Node } from 'three/webgpu'
import {
  cameraProjectionMatrix, float, mix, mx_noise_float, positionView, positionWorldDirection,
  reference, smoothstep, vec3, vec4, wgslFn,
} from 'three/tsl'
import { solarDiscWgsl } from 'slop3.js/webgpu/solar-disc'
import type { UnderwaterView } from '../underwater'
import type { Atmosphere } from '../environment'
import { SUN_DISK_RADIUS } from '../solar-horizon'
import { celestialSky } from './sky-events'
import { horizonHaze } from './weather/aerial'
import { weatherSky } from './weather/sky-light'
import { airWindow, skyGradient, waterIndex } from './water-optics'

const solarDisc = wgslFn<Node[]>(solarDiscWgsl)

/** A thin high veil behind the ray-marched cloud decks, shared by the mirror and main view. */
function clouds(ray: Node<'vec3'>, sky: Node<'vec3'>, air: Atmosphere) {
  const cover = reference('value', 'float', air.cloudiness)
  const drift = reference('value', 'vec2', air.cloudDrift)
  const origin = reference('value', 'vec2', air.skyOrigin)
  const point = ray.xz.div(ray.y.max(.025)).mul(1.25).add(origin.sub(drift).mul(.013))
  const noise = mx_noise_float(point).mul(.58).add(mx_noise_float(point.mul(2.15)).mul(.28))
    .add(mx_noise_float(point.mul(5.1)).mul(.14))
  const fade = smoothstep(.015, .18, ray.y).mul(smoothstep(.06, .35, cover))
  const density = fade.greaterThan(0).select(smoothstep(.28, .61, noise.add(cover.mul(.85))), 0)
  const daylight = reference('value', 'float', air.daylight)
  const lit = mix(vec3(.023, .031, .06), vec3(1.45, 1.50, 1.58), daylight)
  const shade = cover.mul(.54).add(density.mul(.15)).oneMinus()
  return mix(sky, lit.mul(shade), density.mul(fade).mul(.12))
}

/** Draw the sky at the far plane after all opaque geometry. */
export function skyMaterial(air: Atmosphere, water: UnderwaterView) {
  const material = new MeshBasicNodeMaterial({ side: BackSide, depthWrite: false, fog: false, lights: false })
  const view = positionWorldDirection.normalize()
  const submerged = reference('value', 'bool', water.active)
  const depth = reference('value', 'float', water.depth)
  const index = float(waterIndex(depth))
  const ray = submerged.select(view.refract(vec3(0, -1, 0), index), view)
  const sun = reference('value', 'vec3', air.worldSunDirection)
  const daylight = reference('value', 'float', air.daylight)
  const horizon = reference('value', 'color', air.horizon)
  const zenith = reference('value', 'color', air.topColor)
  const gradient = vec3(skyGradient(ray.y, horizon, zenith))
  const visible = reference('value', 'float', air.solarVeil).oneMinus()
  const day = vec3(solarDisc(ray, sun, float(SUN_DISK_RADIUS - .002), float(SUN_DISK_RADIUS + .002),
    daylight, visible))
  const sky = celestialSky(gradient.add(day), ray, sun, air)
  const skyColor = horizonHaze(ray, clouds(ray, sky, air).add(weatherSky(ray, sun, air)), air)
  const window = float(airWindow(view.y, index)).mul(reference('value', 'float', water.skyOpen))
    .mul(smoothstep(10, 22, depth.div(view.y.max(.001))).oneMinus())
  const tint = submerged.select(vec3(.61, .83, .94), vec3(1))
  material.colorNode = mix(reference('haze', 'color', water), skyColor.mul(tint), submerged.select(window, 1))
  material.vertexNode = cameraProjectionMatrix.mul(vec4(positionView, 1)).xyww
  return material
}
