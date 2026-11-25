import { BufferAttribute, BufferGeometry, Mesh, MeshStandardMaterial } from 'three'
import { torchShape } from '../blocks/definitions/basic/torch'
import { SurfaceBuffer } from '../world/mesh/surface-buffer'
import { torchMesh } from '../world/mesh/torch'
import type { BlockTextureAtlas } from './block-texture-atlas'

/** Reuse the standing torch's UVs and atlas channels for both player hands and held models. */
export class HandTorchModels {
  private readonly material: MeshStandardMaterial
  private readonly geometries = new Map<number, BufferGeometry>()

  constructor(atlas: BlockTextureAtlas) {
    this.material = new MeshStandardMaterial({ map: atlas.color, normalMap: atlas.normal,
      emissive: 0xffffff, emissiveMap: atlas.light, emissiveIntensity: 2, roughness: .88, vertexColors: true })
  }

  create(id: number) {
    let geometry = this.geometries.get(id)
    if (!geometry) {
      const buffer = new SurfaceBuffer()
      torchMesh(buffer, [-.5, -.23, -.5], id, torchShape())
      const mesh = buffer.pack()!
      geometry = new BufferGeometry()
        .setAttribute('position', new BufferAttribute(mesh.positions, 3))
        .setAttribute('normal', new BufferAttribute(mesh.normals, 3))
        .setAttribute('uv', new BufferAttribute(mesh.uv, 2))
        .setAttribute('color', new BufferAttribute(mesh.colors, 3, true))
        .setIndex(new BufferAttribute(mesh.indices, 1))
      this.geometries.set(id, geometry)
    }
    return new Mesh(geometry, this.material)
  }
}
