import { MeshBasicNodeMaterial } from 'three/webgpu'
import type { Material, ShaderMaterial } from 'three/webgpu'
import { mix, normalGeometry, positionGeometry, reference, texture, uv, vec3 } from 'three/tsl'
import type { BlockCracks } from '../block-cracks'

/** Project the shared crack pattern along the face normal, in block-local coordinates. */
function crackMaterial(source: ShaderMaterial) {
  const { uniforms, side, polygonOffset, polygonOffsetFactor, polygonOffsetUnits } = source
  const material = new MeshBasicNodeMaterial({
    side, polygonOffset, polygonOffsetFactor, polygonOffsetUnits,
    transparent: true, depthWrite: false, fog: false, toneMapped: false,
  })
  const position = positionGeometry
  const normal = normalGeometry.abs()
  const wall = normal.x.greaterThan(.5).select(position.zy, position.xy)
  const face = normal.y.greaterThan(.5).select(position.xz, wall).toVarying()
  const line = texture(uniforms.pattern.value, face)
  const level = line.r.mul(255).round()
  const stage = reference('value', 'float', uniforms.stage)
  const visible = level.greaterThanEqual(1).and(level.lessThanEqual(stage))
  material.maskNode = uniforms.useMask.value ? visible.and(texture(uniforms.atlas.value, uv()).a.greaterThanEqual(.5)) : visible
  material.colorNode = mix(vec3(.021, .014, .009), vec3(.64, .50, .31), line.g)
  material.opacityNode = mix(.85, .47, line.g)
  return material
}

export class WebGpuCracks {
  private readonly materials = new Map<Material, MeshBasicNodeMaterial>()

  constructor(cracks: BlockCracks) {
    for (const { material } of cracks.meshes) this.materials.set(material, crackMaterial(material))
  }

  material(source: Material) { return this.materials.get(source) }

  dispose() {
    for (const material of this.materials.values()) material.dispose()
    this.materials.clear()
  }
}
