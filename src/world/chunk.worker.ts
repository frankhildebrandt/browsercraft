import type { ChunkRequest, ChunkReply, Reply, TerrainJob } from './jobs'
import { homePreview } from '../game/home-preview'
import { meshColumn } from './mesher'
import { meshLayers } from './mesh/priority'
import { Terrain } from './terrain'
import { columnBuffers } from './column-voxels'
import { MeshSnapshotReceiver } from './mesh-snapshots'

const scope = self as DedicatedWorkerGlobalScope
let terrain: Terrain
let seed: string | undefined
const meshSnapshots = new MeshSnapshotReceiver()

function terrainFor(job: TerrainJob) {
  if (seed !== job.seed || terrain.version !== job.generator || terrain.width !== job.width || terrain.depth !== (job.islandDepth ?? job.width) ||
    terrain.shape !== job.shape || terrain.worldBiome !== job.biome) {
    seed = job.seed
    terrain = new Terrain(seed, job.generator, job.width, job.shape, job.biome, job.islandDepth)
  }
  return terrain
}

scope.onmessage = ({ data: job }: MessageEvent<ChunkRequest>) => {
  if (job.kind === 'preview') {
    scope.postMessage({ kind: 'preview', world: job.world, view: homePreview(terrainFor(job), job.seed) } satisfies ChunkReply)
    return
  }
  const key = { world: job.world, x: job.x, z: job.z, revision: job.revision }
  if (job.kind === 'generate') {
    const { data, oceanFloor, sections } = terrainFor(job).generateColumn(job.x, job.z)
    const reply: Reply = { ...key, kind: job.kind, data, oceanFloor, sections }
    scope.postMessage(reply, columnBuffers({ data, oceanFloor: oceanFloor ?? undefined, sections }))
    return
  }
  const [data, ...neighbors] = meshSnapshots.resolve(job)
  const initial = job.pass?.kind === 'surface' ? meshLayers(data!, neighbors, job.pass.eyeY) : undefined
  const layers = job.pass?.kind === 'depth' ? job.pass.layers : initial?.surface
  const sections = meshColumn(data!, neighbors, job.x, job.z, job.width, layers, job.islandDepth)
  const transfer: ArrayBuffer[] = []
  for (const section of sections) {
    for (const mesh of [section.land, section.glass, section.water]) {
      if (!mesh) continue
      transfer.push(mesh.positions.buffer, mesh.normals.buffer, mesh.colors.buffer, mesh.uv.buffer, mesh.indices.buffer)
      if (mesh.skylight) transfer.push(mesh.skylight.buffer)
    }
    if (section.water) transfer.push(section.water.depth.buffer, section.water.flow.buffer, section.water.swell.buffer)
    if (section.grass) transfer.push(section.grass.buffer)
    if (section.millDrives) transfer.push(section.millDrives.buffer)
    if (section.linerWorks) transfer.push(section.linerWorks.buffer)
    if (section.campfires) transfer.push(section.campfires.buffer)
  }
  const reply: Reply = { ...key, kind: job.kind, sections, deferred: initial?.depth,
    ...(job.pass?.kind === 'depth' ? { depth: true } : {}) }
  scope.postMessage(reply, transfer)
}
