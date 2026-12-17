import { DoubleSide, MeshBasicNodeMaterial, type Node } from 'three/webgpu'
import {
  attribute, cameraPosition, mix, modelWorldMatrix, positionGeometry, renderGroup, smoothstep,
  uniform, vec3, vec4, wgslFn,
} from 'three/tsl'
import { bladeWgsl } from 'slop3.js/webgpu/wind-grass'
import type { DirectionalShadows } from 'slop3.js/three/directional-shadows'
import { PRECIPITATION_GRID } from '../precipitation'
import type { WebGpuSurface } from './surface'
import { dataTexture, renderFloat } from 'slop3.js/three/render-uniforms'

const blade = wgslFn<Node[]>(bladeWgsl(PRECIPITATION_GRID))

export function grassMaterial(surface: WebGpuSurface, shadows: DirectionalShadows) {
  const material = new MeshBasicNodeMaterial({ lights: false, side: DoubleSide })
  const { atmosphere: air, snow } = surface.world
  const root = attribute<'vec3'>('grassRoot', 'vec3')
  const shape = attribute<'vec3'>('grassShape', 'vec3')
  const type = attribute<'float'>('grassType', 'float')
  const world = modelWorldMatrix.mul(vec4(root, 1)).xyz
  const offset = blade(positionGeometry, world, shape, cameraPosition, uniform(air.airWind.value).setGroup(renderGroup),
    renderFloat(() => air.clock.value), surface.grassRange, surface.snow, uniform(snow.exposure.rainOrigin.value).setGroup(renderGroup),
    dataTexture(snow.exposure.rainCeiling.value)) as Node<'vec4'>
  material.positionNode = root.add(offset.xyz)
  const tip = positionGeometry.y
  const frost = offset.w.toVarying().mul(smoothstep(.08, .76, tip))
  const tint = type.greaterThan(2.5).select(vec3(1.14, 1.08, .94), type.greaterThan(1.5).select(vec3(.62, 1.05, .82),
    type.greaterThan(.5).select(vec3(2.65, 1.12, .78), vec3(1))))
  const blades = mix(vec3(.055, .11, .018), vec3(.28, .43, .085), tip.pow(.72))
    .mul(tint).mul(mix(.82, 1.13, shape.y.mul(.73).fract()))
  const light = shadows.visibility.mul(.52).add(.36).mul(renderFloat(() => air.daylight.value)).add(.12)
  material.colorNode = mix(blades, vec3(.69, .76, .82), frost).mul(vec3(light).add(surface.fireflyLight))
  return material
}
