import type { BufferGeometry, InstancedBufferAttribute, Material } from 'three'
import { StorageInstancedBufferAttribute } from 'three/webgpu'
import { GeometryViews } from 'slop3.js/three/geometry-views'
import { InstanceStorage, type InstanceBackend } from 'slop3.js/three/instance-storage'
import { terrainLayout } from 'slop3.js/three/terrain-geometry'

export class WebGpuGeometry extends GeometryViews {
  private matrices?: InstanceStorage<StorageInstancedBufferAttribute>

  constructor() { super(terrainLayout) }

  /** Keep the WebGL instance array and let the last WebGPU model release its forest material. */
  treeMatrices(source: InstancedBufferAttribute, model: BufferGeometry, material: Material, backend: object) {
    this.matrices ??= new InstanceStorage(StorageInstancedBufferAttribute,
      backend as InstanceBackend<StorageInstancedBufferAttribute>)
    return this.matrices.get(source, model, material)
  }

  override dispose() {
    super.dispose()
    this.matrices?.dispose()
    this.matrices = undefined
  }
}
