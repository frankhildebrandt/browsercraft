import { BufferAttribute, BufferGeometry, Mesh, MeshStandardMaterial } from 'three'
import { blocks } from '../blocks/catalog'
import type { Box } from '../blocks/geometry'
import { SurfaceBuffer } from '../world/mesh/surface-buffer'
import { faceTile } from '../world/tiles'
import type { BlockTextureAtlas } from './block-texture-atlas'

const unitCube: Box = [[0, 0, 0], [1, 1, 1]]

/** The cuboid a block shows in the hand, or nothing for sprites, mounts and complex forms. */
export function heldBlockBox(id: number): Box | undefined {
  const block = blocks[id]
  if (!block || block.render === 'empty' || block.render === 'water') return
  if (block.render === undefined || block.render === 'opaque' || block.render === 'foliage') return block.box ?? unitCube
  if (block.render === 'furniture' && !block.parts) return block.box
}

/** Small textured blocks for the free hand, built from the same atlas tiles as the world. */
export class HeldBlocks {
  private readonly material: MeshStandardMaterial
  private readonly meshes = new Map<number, Mesh | undefined>()

  constructor(atlas: BlockTextureAtlas) {
    this.material = new MeshStandardMaterial({ map: atlas.color, normalMap: atlas.normal,
      emissive: 0xffffff, emissiveMap: atlas.light, roughness: .88, vertexColors: true })
  }

  /** A block mesh centered on its own middle, or undefined when the block has no hand form. */
  create(id: number) {
    if (this.meshes.has(id)) return this.meshes.get(id)
    const box = heldBlockBox(id)
    let mesh: Mesh | undefined
    if (box) {
      const buffer = new SurfaceBuffer()
      const [min, max] = box
      buffer.cuboid(-(min[0] + max[0]) / 2, -(min[1] + max[1]) / 2, -(min[2] + max[2]) / 2, box,
        ([x, y, z]) => faceTile(id, y, x, z))
      const packed = buffer.pack()!
      const geometry = new BufferGeometry()
        .setAttribute('position', new BufferAttribute(packed.positions, 3))
        .setAttribute('normal', new BufferAttribute(packed.normals, 3))
        .setAttribute('uv', new BufferAttribute(packed.uv, 2))
        .setAttribute('color', new BufferAttribute(packed.colors, 3, true))
        .setIndex(new BufferAttribute(packed.indices, 1))
      mesh = new Mesh(geometry, this.material)
      mesh.name = 'Block in der Hand'
    }
    this.meshes.set(id, mesh)
    return mesh
  }
}
