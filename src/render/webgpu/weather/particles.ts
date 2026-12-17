import { MeshBasicNodeMaterial } from 'three/webgpu'
import type { Node, ShaderMaterial } from 'three/webgpu'
import {
  attribute, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, float, instanceIndex, positionGeometry,
  reference, uint, vec3, vec4,
} from 'three/tsl'
import { dataTexture } from 'slop3.js/three/render-uniforms'
import { particleFragment, particleVertex } from './particle-shapes'

export function particleMaterial(source: ShaderMaterial, wonder: boolean) {
  const u = source.uniforms
  const scalar = (key: string) => u[key] ? reference('value', 'float', u[key]) : float(0)
  const kind = float(u.kind.value + (wonder ? 6 : 0))
  const time = scalar('clock')
  const detail = scalar('particleDetail')
  const roof = dataTexture((u.roof ?? u.rainCeiling).value)
  const vertex = particleVertex(attribute('offset', 'vec3'), positionGeometry.xy, instanceIndex, cameraPosition, cameraViewMatrix,
    kind, time, scalar('amount'), scalar('brightness'), reference('value', 'vec2', u.wind), reference('value', 'vec2', u.drift),
    reference('value', 'vec2', u.origin ?? u.rainOrigin), roof, wonder ? roof : dataTexture(u.hot.value),
    wonder ? roof : dataTexture(u.fireflyHabitat.value), detail,
    vec4(scalar('ambientDirection'), scalar('ambientLow'), scalar('ambientCoast'), scalar('ambientScale')),
    wonder ? float(0).greaterThan(0) : reference('value', 'bool', u.fireflies))
  const material = new MeshBasicNodeMaterial({ lights: false, transparent: true, depthWrite: false, fog: false,
    toneMapped: false, blending: source.blending })
  const column = (index: number) => vertex.element(uint(index)) as Node<'vec3'>
  material.vertexNode = cameraProjectionMatrix.mul(vec4(column(0), 1))
  material.fragmentNode = particleFragment(positionGeometry.xy.toVarying(), column(1).toVarying(), column(2).toVarying(),
    kind, time, detail, scalar('embers'), scalar('sandTint'), wonder ? vec3(0) : reference('value', 'color', u.ambientColor),
    scalar('ambientGlow'))
  return material
}
