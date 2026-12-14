import { AdditiveBlending, MeshBasicNodeMaterial, type Node } from 'three/webgpu'
import { attribute, cameraProjectionMatrix, modelViewMatrix, modelWorldMatrix, positionGeometry, reference, uint,
  uv, vec4, wgsl, wgslFn } from 'three/tsl'
import { flameNoiseWgsl, flameWgsl, glowWgsl, plumeWgsl, sootWgsl } from 'slop3.js/webgpu/flame-smoke'

const noise = wgsl(flameNoiseWgsl)

const flame = wgslFn<Node[]>(flameWgsl, [noise])

const glow = wgslFn<Node[]>(glowWgsl)

/** The renderer keeps each object's source material while drawing with a shared node material. */
function scalar(key: string) {
  return reference(`material.uniforms.${key}.value`, 'float', null)
}

/** Face the camera while preserving the size and lift of the hand or avatar's flame plane. */
export function torchLayer(halo: boolean) {
  const material = new MeshBasicNodeMaterial({ lights: false, transparent: true, depthWrite: false, fog: false, blending: AdditiveBlending })
  const axis = modelWorldMatrix.element(uint(0)) as Node<'vec4'>
  const center = modelViewMatrix.mul(vec4(0, 0, 0, 1))
  material.vertexNode = cameraProjectionMatrix.mul(center.add(vec4(positionGeometry.xy.mul(axis.xyz.length()), 0, 0)))
  material.fragmentNode = (halo ? glow : flame)(uv(), scalar('time'), scalar('seed'))
  return material
}

const plume = wgslFn<Node[]>(plumeWgsl)

const soot = wgslFn<Node[]>(sootWgsl, [noise])

/** Animate the liner's existing indexed puff quads in one draw per funnel. */
export function funnelSmoke() {
  const material = new MeshBasicNodeMaterial({ lights: false, transparent: true, depthWrite: false, fog: false })
  const corner = attribute<'vec2'>('corner', 'vec2')
  const puff = attribute<'vec2'>('puff', 'vec2')
  const time = scalar('smokeClock')
  const age = time.mul(.034).add(puff.x).fract()
  const wind = reference('material.uniforms.smokeWind.value', 'vec2', null)
  const view = plume(corner, age, puff.y, wind, modelViewMatrix) as Node<'vec4'>
  material.vertexNode = cameraProjectionMatrix.mul(view)
  material.fragmentNode = soot(corner, age.toVarying(), puff.y, time, scalar('smokeLight'))
  return material
}
