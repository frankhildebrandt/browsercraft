import type { Node } from 'three/webgpu'
import { reference, wgsl, wgslFn } from 'three/tsl'
import { rainbowBandWgsl, skyOpticsWgsl } from 'slop3.js/webgpu/sky-optics'
import type { Atmosphere } from '../../environment'
import { RAINBOW_PRIMARY, RAINBOW_SECONDARY, SUN_HALO } from '../../weather-sky'

const skyLight = wgslFn<Node[]>(skyOpticsWgsl({
  primary: RAINBOW_PRIMARY, secondary: RAINBOW_SECONDARY, halo: SUN_HALO,
}), [wgsl(rainbowBandWgsl)])

export function weatherSky(ray: Node<'vec3'>, sun: Node<'vec3'>, air: Atmosphere) {
  return skyLight(ray, sun, reference('value', 'float', air.rainbow), reference('value', 'float', air.halo),
    reference('value', 'vec2', air.lightningHeading), reference('value', 'float', air.stormFlash),
    reference('value', 'float', air.sheetLightning), reference('value', 'float', air.cloudiness)) as Node<'vec3'>
}
