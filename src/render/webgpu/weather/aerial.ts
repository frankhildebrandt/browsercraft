import type { Node, NodeMaterial } from 'three/webgpu'
import {
  attribute, cameraPosition, float, mix, output, positionWorld, renderGroup, screenCoordinate, smoothstep,
  uniform, vec2, vec3, vec4, wgslFn,
} from 'three/tsl'
import { aerialTransmissionWgsl as transmission } from 'slop3.js/webgpu/aerial-perspective'
import { WATERLINE } from '../../../world/ocean'
import type { AerialFogUniforms } from '../../aerial-fog'
import type { Atmosphere } from '../../environment'
import type { UnderwaterView } from '../../underwater'
import { renderFloat } from 'slop3.js/three/render-uniforms'

export const aerialTransmissionWgsl = transmission(WATERLINE)
export const aerialTransmission = wgslFn<Node[]>(aerialTransmissionWgsl)

/** Blend sky and terrain into the same horizon, including the darker strip of distant sea. */
export function horizonHaze(ray: Node<'vec3'>, color: Node<'vec3'>, air: Atmosphere) {
  const haze = smoothstep(.11, .82, renderFloat(() => air.weatherMist.value))
    .mul(mix(1, .55, smoothstep(.015, .66, ray.y)))
    .max(renderFloat(() => air.localHaze.value).mul(smoothstep(0, .19, ray.y).oneMinus()))
    .max(renderFloat(() => air.seaMist.value))
  const tint = mix(uniform(air.mistColor.value).setGroup(renderGroup), uniform(air.topColor.value).setGroup(renderGroup),
    smoothstep(.01, .72, ray.y).mul(.47))
  const horizon = renderFloat(() => air.seaHorizon.value)
  const sea = smoothstep(-.0013, .0013, ray.y.sub(horizon)).oneMinus().mul(haze.mul(.55).oneMinus())
  return mix(color, tint, haze).mul(mix(vec3(1), vec3(.77, .86, .94), sea))
}

/** Keep the interior of dark caves clear when neither the surface nor the camera sees the sky. */
export function aerialFog(fog: AerialFogUniforms, air: Atmosphere, water: UnderwaterView, voxel: boolean) {
  const submerged = renderFloat(() => Number(fog.fogUnderwater.value)).greaterThan(0)
  const transmission = float(aerialTransmission(cameraPosition, positionWorld,
    uniform(fog.fogDistances.value).setGroup(renderGroup), uniform(fog.lowlandDrift.value).setGroup(renderGroup),
    renderFloat(() => fog.aerialWeatherDetail.value), renderFloat(() => fog.precipitationHaze.value),
    renderFloat(() => fog.lowlandMist.value), submerged))
  const ray = positionWorld.sub(cameraPosition).normalize()
  const sky = mix(uniform(air.horizon.value).setGroup(renderGroup), uniform(air.topColor.value).setGroup(renderGroup),
    ray.y.clamp().sqrt())
  const tint = submerged.select(vec3(uniform(water.haze).setGroup(renderGroup)), horizonHaze(ray, sky, air))
  const outside = voxel ? smoothstep(.06, .72, renderFloat(() => fog.viewerExposure.value))
    .max(smoothstep(.025, .38, attribute<'float'>('skylight', 'float'))).max(submerged.select(1, 0)) : 1
  const amount = transmission.oneMinus().mul(outside).toVar()
  return amount.greaterThan(0).select(vec4(mix(output.rgb, tint, amount), output.a), output)
}

/** Fade the island during sea travel without changing depth order or the LOD masks. */
export function fadeIsland(visibility: { value: number }, ...materials: NodeMaterial[]) {
  const grain = screenCoordinate.xy.floor().dot(vec2(.06711056, .00583715)).fract().mul(52.9829189).fract()
  const visible = grain.lessThan(renderFloat(() => visibility.value))
  for (const material of materials) {
    material.maskNode = material.maskNode ? visible.and(material.maskNode as Node<'bool'>) : visible
  }
}
