import type { Job, Reply } from './jobs'
import { meshColumn } from './mesher'
import { meshLayers } from './mesh/priority'
import { Terrain } from './terrain'
import { columnBuffers } from './column-voxels'

const scope = self as DedicatedWorkerGlobalScope
let terrain: Terrain
let seed: string | undefined

scope.onmessage = ({ data: job }: MessageEvent<Job>) => {
  const key = { world: job.world, x: job.x, z: job.z, revision: job.revision }
  if (job.kind === 'generate') {
    if (seed !== job.seed || terrain.version !== job.generator || terrain.width !== job.width || terrain.depth !== (job.islandDepth ?? job.width) ||
      terrain.shape !== job.shape || terrain.biome !== job.biome) {
      seed = job.seed
      terrain = new Terrain(seed, job.generator, job.width, job.shape, job.biome, job.islandDepth)
    }
    const { data, oceanFloor, sections } = terrain.generateColumn(job.x, job.z)
    const reply: Reply = { ...key, kind: job.kind, data, oceanFloor, sections }
    scope.postMessage(reply, columnBuffers({ data, oceanFloor: oceanFloor ?? undefined, sections }))
    return
  }
  const initial = job.pass?.kind === 'surface' ? meshLayers(job.data, job.neighbors, job.pass.eyeY) : undefined
  const layers = job.pass?.kind === 'depth' ? job.pass.layers : initial?.surface
  const sections = meshColumn(job.data, job.neighbors, job.x, job.z, job.width, layers, job.islandDepth)
  const transfer: ArrayBuffer[] = []
  for (const section of sections) {
    for (const mesh of [section.land, section.glass, section.water]) {
      if (!mesh) continue
      transfer.push(mesh.positions.buffer, mesh.normals.buffer, mesh.colors.buffer, mesh.uv.buffer, mesh.indices.buffer)
      if (mesh.skylight) transfer.push(mesh.skylight.buffer)
    }
    if (section.water) transfer.push(section.water.depth.buffer, section.water.flow.buffer, section.water.swell.buffer)
    if (section.grass) transfer.push(section.grass.buffer)
    if (section.campfires) transfer.push(section.campfires.buffer)
  }
  const reply: Reply = { ...key, kind: job.kind, sections, deferred: initial?.depth,
    ...(job.pass?.kind === 'depth' ? { depth: true } : {}) }
  scope.postMessage(reply, transfer)
}
