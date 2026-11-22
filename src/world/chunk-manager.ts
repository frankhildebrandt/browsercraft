import { MAX, MIN, chunkOf, columnKey } from './grid'
import type { Vec3 } from './grid'
import { applyReply } from './jobs'
import type { Job, Reply } from './jobs'
import type { SectionMesh } from './mesher'
import { MESH_NEIGHBORS } from './water-level'
import type { Column, World } from './world'

interface Sink {
  setColumn(x: number, z: number, sections: readonly SectionMesh[]): void
  removeColumn(x: number, z: number): void
}

interface WorkerSlot { worker: Worker; busy?: string }
const MIN_CHUNK = chunkOf(MIN)
const MAX_CHUNK = chunkOf(MAX)
const POOL_SIZE = 2

export class ChunkManager {
  private readonly slots: WorkerSlot[] = []
  private desired: Column[] = []
  private signature = ''
  private stopped = false
  private failed = false

  constructor(private readonly world: World, private readonly sink: Sink, private readonly fail: (error: string) => void) {
    try {
      for (let index = 0; index < POOL_SIZE; index++) {
        const worker = new Worker(new URL('./chunk.worker.ts', import.meta.url), { type: 'module' })
        const slot: WorkerSlot = { worker }
        worker.onmessage = ({ data }: MessageEvent<Reply>) => this.receive(slot, data)
        worker.onerror = () => this.onError()
        worker.onmessageerror = () => this.onError()
        this.slots.push(slot)
      }
    } catch {
      queueMicrotask(() => this.onError())
    }
  }

  get loaded() {
    let count = 0
    for (const column of this.world.columns.values()) if (column.data) count++
    return count
  }

  get pending() {
    return this.desired.filter(column => !column.data || column.revision !== column.meshed).length
  }

  update([x, , z]: Vec3, radius: number) {
    if (this.stopped || this.failed) return
    const cx = chunkOf(x)
    const cz = chunkOf(z)
    const signature = `${cx},${cz},${radius}`
    if (this.signature !== signature) {
      this.signature = signature
      for (const column of this.world.columns.values()) {
        if (Math.max(Math.abs(cx - column.x), Math.abs(cz - column.z)) <= radius) continue
        this.world.remove(column.x, column.z)
        this.sink.removeColumn(column.x, column.z)
      }
      this.desired = []
      for (let wz = Math.max(MIN_CHUNK, cz - radius); wz <= Math.min(MAX_CHUNK, cz + radius); wz++) {
        for (let wx = Math.max(MIN_CHUNK, cx - radius); wx <= Math.min(MAX_CHUNK, cx + radius); wx++) {
          this.desired.push(this.world.request(wx, wz))
        }
      }
      const distance = (column: Column) => (cx - column.x) ** 2 + (cz - column.z) ** 2
      this.desired.sort((a, b) => distance(a) - distance(b))
    }
    this.pump()
  }

  dispose() {
    this.stopped = true
    for (const slot of this.slots) slot.worker.terminate()
    for (const column of this.world.columns.values()) this.sink.removeColumn(column.x, column.z)
  }

  private receive(slot: WorkerSlot, reply: Reply) {
    if (this.stopped || this.failed) return
    slot.busy = undefined
    if (applyReply(this.world, reply) && reply.kind === 'mesh') this.sink.setColumn(reply.x, reply.z, reply.sections)
    this.pump()
  }

  private onError() {
    if (this.stopped || this.failed) return
    this.failed = true
    for (const slot of this.slots) slot.worker.terminate()
    this.fail('Die Weltberechnung im Hintergrund wurde unterbrochen. Über die Weltübersicht kannst du die Welt erneut laden.')
  }

  private pump() {
    for (const slot of this.slots) {
      if (slot.busy) continue
      const column = this.desired.find(candidate => candidate.revision !== candidate.meshed &&
        !this.slots.some(other => other.busy === columnKey(candidate.x, candidate.z)))
      if (!column) return
      const { x, z, revision } = column
      const key = { world: this.world.id, x, z, revision }
      slot.busy = columnKey(x, z)
      if (!column.data) {
        const job: Job = { ...key, kind: 'generate', seed: this.world.seed, generator: this.world.terrain.version }
        slot.worker.postMessage(job)
        continue
      }
      const data = this.world.meshData(x, z)!
      const neighbors = MESH_NEIGHBORS.map(([dx, dz]) => this.world.meshData(x + dx, z + dz))
      const job: Job = { ...key, kind: 'mesh', data, neighbors }
      slot.worker.postMessage(job, [data.buffer, ...neighbors.flatMap(neighbor => neighbor ? [neighbor.buffer] : [])])
    }
  }
}
