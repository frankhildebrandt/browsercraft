import type { BufferGeometry, InstancedBufferAttribute, Material } from 'three'
import { StorageInstancedBufferAttribute } from 'three/webgpu'
import { GeometryViews } from 'slop3.js/three/geometry-views'
import { TerrainGeometry } from '../terrain-geometry'

interface StorageBackend {
  get(attribute: object): { buffer?: GPUBuffer }
  destroyAttribute(attribute: object): void
}

/** Water uses flow and depth in place of the land atlas. Both layouts share the original float arrays. */
function terrainLayout(source: BufferGeometry) {
  if (!(source instanceof TerrainGeometry)) return
  const water = source.hasAttribute('waterDepth')
  const share = water ? ['position', 'waterDepth', 'waterFlow'] : ['position', 'uv']
  const interleave = water ? ['normal', 'waterSwell'] : ['normal', 'color']
  if (source.hasAttribute('skylight')) interleave.push('skylight')
  return { share, interleave }
}

export class WebGpuGeometry extends GeometryViews {
  private readonly matrices = new Map<InstancedBufferAttribute, StorageInstancedBufferAttribute>()

  constructor() { super(terrainLayout) }

  /** Keep fixed forest transforms resident. Three uploads small uniform-backed instance arrays on every draw. */
  treeMatrices(source: InstancedBufferAttribute, model: BufferGeometry, material: Material, backend: object) {
    const cached = this.matrices.get(source)
    if (cached) return cached
    const view = new StorageInstancedBufferAttribute(source.array, source.itemSize)
    this.matrices.set(source, view)
    const release = () => {
      model.removeEventListener('dispose', release)
      this.matrices.delete(source)
      const storage = backend as StorageBackend
      if (storage.get(view).buffer) storage.destroyAttribute(view)
      if (!this.matrices.size) material.dispose()
    }
    model.addEventListener('dispose', release)
    return view
  }
}
