import { chunkOf, columnKey } from './grid'
import type { Vec3 } from './grid'
import { applyReply } from './jobs'
import type { Job, MeshPass, Reply } from './jobs'
import type { SectionMesh } from './mesher'
import { MESH_NEIGHBORS } from './water-level'
import type { Column, World } from './world'
import { columnBuffers } from './column-voxels'
import { MeshPublication } from './mesh-publication'
import { GeneratedColumns } from './generated-columns'
import { nearMeshHeight } from './mesh/priority'

interface Sink {
  setColumn(x: number, z: number, sections: readonly SectionMesh[]): void
  appendColumn?(x: number, z: number, sections: readonly SectionMesh[]): void
  removeColumn(x: number, z: number): void
}

interface WorkerSlot { worker: Worker; busy?: string; depth?: boolean }
interface DepthWork { revision: number; layers: readonly number[] }
const POOL_SIZE = 2

export class ChunkManager {
  private readonly slots: WorkerSlot[] = []
  private readonly publication: MeshPublication
  private readonly terrainCache = new GeneratedColumns()
  private readonly depth = new Map<Column, DepthWork>()
  private desired: Column[] = []
  private focus: Vec3 = [0, 0, 0]
  private signature = ''
  private stopped = false
  private failed = false

  constructor(private readonly world: World, private readonly sink: Sink, private readonly fail: (error: string) => void,
    private readonly canMesh = () => true) {
    this.publication = new MeshPublication((x, z, sections) => sink.setColumn(x, z, sections))
    this.world.onMeshOpening = columns => this.publication.join(columns)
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

  get pendingSurface() {
    return this.desired.filter(column => !column.data || column.revision !== column.meshed).length
  }

  get pending() {
    let count = this.pendingSurface
    for (const [column, depth] of this.depth) if (column.revision === depth.revision) count++
    return count
  }

  update([x, y, z]: Vec3, radius: number) {
    if (this.stopped || this.failed) return
    const cx = chunkOf(x)
    const cz = chunkOf(z)
    this.focus = [cx, y, cz]
    const signature = `${cx},${cz},${radius}`
    if (this.signature !== signature) {
      this.signature = signature
      for (const column of this.world.columns.values()) {
        if (Math.max(Math.abs(cx - column.x), Math.abs(cz - column.z)) <= radius) continue
        this.world.remove(column.x, column.z)
        this.depth.delete(column)
        this.sink.removeColumn(column.x, column.z)
        this.publication.unload(column)
      }
      this.desired = []
      const { minX, minZ, maxX, maxZ } = this.world.terrain
      for (let wz = Math.max(chunkOf(minZ), cz - radius); wz <= Math.min(chunkOf(maxZ), cz + radius); wz++) {
        for (let wx = Math.max(chunkOf(minX), cx - radius); wx <= Math.min(chunkOf(maxX), cx + radius); wx++) {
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
    this.world.onMeshOpening = undefined
    for (const slot of this.slots) slot.worker.terminate()
    for (const column of this.world.columns.values()) this.sink.removeColumn(column.x, column.z)
  }

  private receive(slot: WorkerSlot, reply: Reply) {
    if (this.stopped || this.failed) return
    slot.busy = undefined
    slot.depth = false
    if (reply.kind === 'generate' && reply.world === this.world.id) {
      const key = columnKey(reply.x, reply.z)
      const column = this.world.columns.get(key)
      if (column?.revision === reply.revision && !column.data) this.terrainCache.remember(key, reply)
    }
    if (applyReply(this.world, reply) && reply.kind === 'mesh') {
      const column = this.world.columns.get(columnKey(reply.x, reply.z))!
      if (reply.depth) {
        this.depth.delete(column)
        this.sink.appendColumn?.(reply.x, reply.z, reply.sections)
      } else {
        if (reply.deferred?.length) this.depth.set(column, { revision: reply.revision, layers: reply.deferred })
        this.publication.accept(column, reply)
      }
    }
    this.pump()
  }

  private onError() {
    if (this.stopped || this.failed) return
    this.failed = true
    for (const slot of this.slots) slot.worker.terminate()
    this.fail('Die Weltberechnung im Hintergrund wurde unterbrochen. Über die Weltübersicht kannst du die Welt erneut laden.')
  }

  private pump() {
    const canMesh = this.canMesh()
    for (const slot of this.slots) {
      if (slot.busy) continue
      const surface = this.nextColumn(canMesh)
      // A spare worker stays available for new foreground work when the player moves.
      const depth = canMesh && (!surface || this.distance(surface) > 2) && !this.slots.some(other => other.depth) &&
        this.nextDepth(Boolean(surface) || this.pendingSurface > 0)
      const column = depth || surface
      if (!column) return
      const { x, z, revision } = column
      const key = { world: this.world.id, x, z, revision, width: this.world.width, islandDepth: this.world.depth, generator: this.world.terrain.version }
      slot.busy = columnKey(x, z)
      slot.depth = Boolean(depth)
      if (!column.data) {
        const { shape, biome } = this.world.terrain
        const job: Job = { ...key, kind: 'generate', seed: this.world.seed, shape, biome }
        slot.worker.postMessage(job)
        continue
      }
      const data = this.world.meshData(x, z)!
      const neighbors = MESH_NEIGHBORS.map(([dx, dz]) => this.world.meshData(x + dx, z + dz))
      let pass: MeshPass | undefined
      if (depth) pass = { kind: 'depth', layers: this.depth.get(column)!.layers }
      else if (column.meshed < 0 && this.sink.appendColumn) pass = { kind: 'surface', eyeY: this.focus[1] }
      else this.depth.delete(column)
      const job: Job = { ...key, kind: 'mesh', data, neighbors, pass }
      slot.worker.postMessage(job, [...columnBuffers(data), ...neighbors.flatMap(neighbor => neighbor ? columnBuffers(neighbor) : [])])
    }
  }

  private busy(column: Column) {
    const key = columnKey(column.x, column.z)
    return this.slots.some(slot => slot.busy === key)
  }

  private distance(column: Column) {
    return Math.max(Math.abs(this.focus[0] - column.x), Math.abs(this.focus[2] - column.z))
  }

  private nextDepth(urgent: boolean) {
    if (!this.depth.size) return
    for (const column of this.desired) {
      const work = this.depth.get(column)
      if (!work || work.revision !== column.revision || this.busy(column)) continue
      if (!urgent || this.distance(column) <= 2 && work.layers.some(layer => nearMeshHeight(layer, this.focus[1]))) return column
    }
  }

  /** Populate adjacent data first so streaming does not rebuild the same visible seam repeatedly. */
  private nextColumn(canMesh: boolean): Column | undefined {
    for (const column of this.desired) {
      if (column.revision === column.meshed) continue
      if (!canMesh && this.distance(column) > 1 || this.busy(column)) continue
      const key = columnKey(column.x, column.z)
      if (!column.data) {
        const cached = this.terrainCache.get(key)
        if (!cached) return column
        this.world.acceptData(column.x, column.z, column.revision, cached.data, cached.oceanFloor, cached.sections)
      }
      if (!canMesh) continue
      const neighborsPending = MESH_NEIGHBORS.some(([dx, dz]) => {
        const neighbor = this.world.columns.get(columnKey(column.x + dx, column.z + dz))
        return neighbor !== undefined && !neighbor.data
      })
      if (!neighborsPending) return column
    }
  }
}
