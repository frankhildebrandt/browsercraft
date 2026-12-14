import { BackSide, MeshBasicNodeMaterial } from 'three/webgpu'
import type { Node, ShaderMaterial } from 'three/webgpu'
import {
  cameraPosition, cameraProjectionMatrix, cameraViewMatrix, positionView, positionWorld, reference, screenCoordinate,
  texture3D, uint, vec4, wgsl, wgslFn,
} from 'three/tsl'
import { cloudDensityWgsl, cloudMarchWgsl } from 'slop3.js/webgpu/volumetric-clouds'

const march = wgslFn<Node[]>(cloudMarchWgsl(), [wgsl(cloudDensityWgsl)])

export function cloudMaterial(source: ShaderMaterial) {
  const u = source.uniforms
  const scalar = (key: string) => reference('value', 'float', u[key])
  const field = texture3D(u.cloudNoise.value)
  const result = march(cameraPosition, positionWorld, screenCoordinate.xy, cameraProjectionMatrix.mul(cameraViewMatrix),
    reference('value', 'vec3', u.cloudCenter), reference('value', 'vec3', u.cloudHalfSize),
    reference('value', 'vec2', u.cloudAxis), reference('value', 'bool', u.cloudStreet),
    reference('value', 'vec2', u.cloudDrift), reference('value', 'vec2', u.skyOrigin),
    scalar('cloudOffset'), scalar('cloudCover'), scalar('cloudWeight'), scalar('cloudSteps'), field, field,
    reference('value', 'vec3', u.worldSunDirection), scalar('daylight'), scalar('solarWarmth'), scalar('solarCloudLight'),
    scalar('stormFlash'), scalar('ash'), scalar('weatherMist'), reference('value', 'color', u.mistColor))
  const info = result.element(uint(1)) as Node<'vec3'>
  const material = new MeshBasicNodeMaterial({ lights: false, side: BackSide, transparent: true, depthWrite: false, fog: false })
  const clip = cameraProjectionMatrix.mul(vec4(positionView, 1))
  material.vertexNode = vec4(clip.xy, clip.z.min(clip.w.mul(.999999)), clip.w)
  material.fragmentNode = vec4(result.element(uint(0)) as Node<'vec3'>, info.x)
  material.depthNode = info.y
  return material
}
