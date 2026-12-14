import { REVISION } from 'three/webgpu'
import type { WebGPURenderer } from 'three/webgpu'
import { IndexedPass, StaticGeometry } from 'slop3.js/three/batches'
import type { StaticDraws } from 'slop3.js/three/static-draws'
import { terrainPage } from '../terrain-page'
import { DEFAULT_TERRAIN_BATCHING, type WebGpuOptions } from './options'

const layout = { position: 3, uv: 2, normal: 3, color: 3, skylight: 1 }
const { verticesPerPage, indicesPerPage, meshesPerPage } = terrainPage
const cachedViews = 3

/** A page changes its draw range for every run. Only reuse direct submissions, never record these runs as bundles. */
export function terrainBatches(renderer: WebGPURenderer, device: GPUDevice,
  mode: WebGpuOptions['batchTerrain'] = DEFAULT_TERRAIN_BATCHING, direct?: StaticDraws) {
  if (!mode) return
  if (REVISION !== '183') throw new Error('Geländebatches benötigen Three.js r183.')
  const storage = new StaticGeometry(device, layout, verticesPerPage, indicesPerPage, meshesPerPage, mode === true ? cachedViews : mode)
  return new IndexedPass(renderer, device, storage, (mesh, scene, camera, lights, clipping) => {
    if (direct?.submit(renderer.info, mesh, mesh.geometry, mesh.material, camera, lights, clipping)) return
    renderer.renderObject(mesh, scene, camera, mesh.geometry, mesh.material, null, lights, clipping)
  })
}
