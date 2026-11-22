import type { Job, Reply } from './jobs'
import { meshColumn } from './mesher'
import { Terrain } from './terrain'

const scope = self as DedicatedWorkerGlobalScope
let terrain: Terrain
let seed: string | undefined

scope.onmessage = ({ data: job }: MessageEvent<Job>) => {
  const key = { world: job.world, x: job.x, z: job.z, revision: job.revision }
  if (job.kind === 'generate') {
    if (seed !== job.seed || terrain.version !== job.generator) {
      seed = job.seed
      terrain = new Terrain(seed, job.generator)
    }
    const data = terrain.generate(job.x, job.z)
    const reply: Reply = { ...key, kind: job.kind, data }
    scope.postMessage(reply, [data.buffer])
    return
  }
  const sections = meshColumn(job.data, job.neighbors, job.x, job.z)
  const transfer: ArrayBuffer[] = []
  for (const section of sections) {
    for (const mesh of [section.land, section.water]) {
      if (mesh) transfer.push(mesh.positions.buffer, mesh.normals.buffer, mesh.colors.buffer, mesh.uv.buffer, mesh.indices.buffer)
    }
    if (section.water) transfer.push(section.water.depth.buffer, section.water.flow.buffer)
    if (section.grass) transfer.push(section.grass.buffer)
    if (section.campfires) transfer.push(section.campfires.buffer)
  }
  const reply: Reply = { ...key, kind: job.kind, sections }
  scope.postMessage(reply, transfer)
}
