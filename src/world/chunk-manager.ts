import { chunkOf, columnKey } from './grid'
import type { Vec3 } from './grid'
import { applyReply } from './jobs'
import type { ChunkReply, ChunkRequest, Job, MeshPass } from './jobs'
import type { PreviewView } from '../game/home-preview'
import type { SectionMesh } from './mesher'
import { MESH_NEIGHBORS } from './water-level'
import type { Column, World } from './world'
import { MeshPublication } from './mesh-publication'
import { MeshSnapshotSender } from './mesh-snapshots'
import { GeneratedColumns } from './generated-columns'
import { nearMeshHeight } from './mesh/priority'

export interface ChunkSink {
  setColumn(x: number, z: number, sections: readonly SectionMesh[]): void
  appendColumn?(x: number, z: number, sections: readonly SectionMesh[]): void
  removeColumn(x: number, z: number): void
}

interface WorkerSlot { worker: Worker; snapshots: MeshSnapshotSender; busy?: string; depth?: readonly number[]; reply?: ChunkReply }
interface DepthWork { revision: number; layers: readonly number[] }
const MIN_WORKERS = 2
const MAX_WORKERS = 4
/** Cores left for the main thread and the overview, save and audio workers. */
const RESERVED_CORES = 2

/** Size the chunk worker pool from the reported core count, keeping two workers on small or unknown devices. */
export function chunkWorkerCount(cores: number | undefined) {
  if (!cores) return MIN_WORKERS
  return Math.min(MAX_WORKERS, Math.max(MIN_WORKERS, cores - RESERVED_CORES))
}
const FRAME_BUDGET_MS = 4

export class ChunkManager {
  private readonly slots: WorkerSlot[] = []
  private readonly publication: MeshPublication
  private readonly terrainCache = new GeneratedColumns()
  private readonly depth = new Map<Column, DepthWork>()
  private depthIdle = false
  private desired: Column[] = []
  private focus: Vec3 = [0, 0, 0]
  private signature = ''
  private stopped = false
  private failed = false
  private previewReady?: (view: PreviewView) => void
  private nextReplySlot = 0
  private meshTransfer = 0

  constructor(private readonly world: World, private readonly sink: ChunkSink, private readonly fail: (error: string) => void,
    private readonly canMesh = () => true, private readonly timing?: (ms: number) => void) {
    this.publication = new MeshPublication((x, z, sections) => sink.setColumn(x, z, sections))
    this.world.onMeshOpening = columns => this.publication.join(columns)
    try {
      for (let index = chunkWorkerCount(globalThis.navigator?.hardwareConcurrency); index > 0; index--) {
        const worker = new Worker(new URL('./chunk.worker.ts', import.meta.url), { type: 'module' })
        const slot: WorkerSlot = { worker, snapshots: new MeshSnapshotSender() }
        worker.onmessage = ({ data }: MessageEvent<ChunkReply>) => { if (!this.stopped && !this.failed) slot.reply = data }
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

  get meshInputBytes() { return this.meshTransfer }

  get pendingSurface() {
    let count = 0
    for (const column of this.desired) if (!column.data || column.revision !== column.meshed) count++
    return count
  }

  get pending() {
    let count = this.pendingSurface
    for (const [column, depth] of this.depth) if (this.depthVisible(column, depth)) count++
    return count
  }

  requestPreview(ready: (view: PreviewView) => void) {
    const slot = this.slots[0]
    if (!slot || slot.busy || this.stopped || this.failed) return
    const { id, seed, terrain } = this.world
    this.previewReady = ready
    slot.busy = 'preview'
    slot.worker.postMessage({ kind: 'preview', world: id, seed, width: terrain.width, islandDepth: terrain.depth,
      shape: terrain.shape, biome: terrain.biome, generator: terrain.version } satisfies ChunkRequest)
  }

  update(position: Vec3 | undefined, radius: number, ahead?: Vec3) {
    if (this.stopped || this.failed) return
    const deadline = performance.now() + FRAME_BUDGET_MS
    if (position) this.moveFocus(position, radius, ahead)
    let meshed = false
    const first = this.nextReplySlot
    for (let offset = 0; offset < this.slots.length; offset++) {
      const index = (first + offset) % this.slots.length
      const slot = this.slots[index]
      const reply = slot.reply
      if (!reply || (meshed && reply.kind === 'mesh')) continue
      const start = performance.now()
      this.receive(slot, reply)
      this.timing?.(performance.now() - start)
      this.nextReplySlot = (index + 1) % this.slots.length
      meshed ||= reply.kind === 'mesh'
      if (performance.now() >= deadline) return
    }
    this.pump(deadline)
  }

  private moveFocus([x, y, z]: Vec3, radius: number, ahead?: Vec3) {
    const cx = chunkOf(x)
    const cz = chunkOf(z)
    if (chunkOf(y) !== chunkOf(this.focus[1])) this.depthIdle = false
    this.focus = [cx, y, cz]
    const ax = ahead ? chunkOf(ahead[0]) - cx : 0, az = ahead ? chunkOf(ahead[2]) - cz : 0
    const signature = `${cx},${cz},${radius},${ax},${az}`
    if (this.signature !== signature) {
      this.signature = signature
      this.depthIdle = false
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
      const travel = ax ** 2 + az ** 2
      const distance = (column: Column) => {
        const dx = column.x - cx, dz = column.z - cz
        if (travel < 1) return dx ** 2 + dz ** 2
        const t = Math.max(0, Math.min(1, (dx * ax + dz * az) / travel))
        return (dx - ax * t) ** 2 + (dz - az * t) ** 2 + travel * t * t * .14
      }
      this.desired.sort((a, b) => distance(a) - distance(b))
    }
  }

  dispose() {
    this.stopped = true
    this.world.onMeshOpening = undefined
    for (const slot of this.slots) {
      slot.worker.terminate()
      slot.reply = undefined
    }
    this.previewReady = undefined
    for (const column of this.world.columns.values()) this.sink.removeColumn(column.x, column.z)
  }

  private receive(slot: WorkerSlot, reply: ChunkReply) {
    if (this.stopped || this.failed) return
    const previousLayers = slot.depth
    slot.busy = undefined
    slot.depth = undefined
    slot.reply = undefined
    this.depthIdle = false
    if (reply.kind === 'preview') {
      if (reply.world === this.world.id) this.previewReady?.(reply.view)
      this.previewReady = undefined
      return
    }
    if (reply.kind === 'generate' && reply.world === this.world.id) {
      const key = columnKey(reply.x, reply.z)
      const column = this.world.columns.get(key)
      if (column?.revision === reply.revision && !column.data) this.terrainCache.remember(key, reply)
    }
    if (applyReply(this.world, reply) && reply.kind === 'mesh') {
      const column = this.world.columns.get(columnKey(reply.x, reply.z))!
      if (reply.depth) {
        const work = this.depth.get(column)
        if (work?.revision === reply.revision && previousLayers) {
          const remaining = work.layers.filter(layer => !previousLayers.includes(layer))
          if (remaining.length) this.depth.set(column, { ...work, layers: remaining })
          else this.depth.delete(column)
        }
        this.sink.appendColumn?.(reply.x, reply.z, reply.sections)
      } else {
        if (reply.deferred?.length) this.depth.set(column, { revision: reply.revision, layers: reply.deferred })
        else this.depth.delete(column)
        this.publication.accept(column, reply)
      }
    }
  }

  private onError() {
    if (this.stopped || this.failed) return
    this.failed = true
    for (const slot of this.slots) slot.worker.terminate()
    this.fail('Die Weltberechnung im Hintergrund wurde unterbrochen. Über die Weltübersicht kannst du die Welt erneut laden.')
  }

  private pump(deadline: number) {
    const canMesh = this.canMesh()
    for (const slot of this.slots) {
      if (performance.now() >= deadline) return
      if (slot.busy) continue
      const surface = this.nextColumn(canMesh, deadline)
      // A spare worker stays available for new foreground work when the player moves.
      const depth = canMesh && (!surface || this.distance(surface) > 2) && !this.slots.some(other => other.depth) &&
        this.nextDepth()
      const column = depth ? depth.column : surface
      if (!column) return
      const { x, z, revision } = column
      const key = { world: this.world.id, x, z, revision, width: this.world.width, islandDepth: this.world.depth, generator: this.world.terrain.version }
      slot.busy = columnKey(x, z)
      slot.depth = depth ? depth.layers : undefined
      if (!column.data) {
        const { shape, biome } = this.world.terrain
        const job: Job = { ...key, kind: 'generate', seed: this.world.seed, shape, biome }
        slot.worker.postMessage(job)
        continue
      }
      const neighbors = MESH_NEIGHBORS.map(([dx, dz]) => this.world.columns.get(columnKey(x + dx, z + dz)))
      let pass: MeshPass | undefined
      if (depth) pass = { kind: 'depth', layers: depth.layers }
      else if (this.sink.appendColumn) pass = { kind: 'surface', eyeY: this.focus[1] }
      else this.depth.delete(column)
      const { buffers, ...snapshots } = slot.snapshots.prepare(this.world, [column, ...neighbors])
      const job: Job = { ...key, kind: 'mesh', ...snapshots, pass }
      for (const buffer of buffers) this.meshTransfer += buffer.byteLength
      slot.worker.postMessage(job, buffers)
    }
  }

  private busy(column: Column) {
    const key = columnKey(column.x, column.z)
    return this.slots.some(slot => slot.busy === key)
  }

  private distance(column: Column) {
    return Math.max(Math.abs(this.focus[0] - column.x), Math.abs(this.focus[2] - column.z))
  }

  private depthVisible(column: Column, work: DepthWork) {
    return work.revision === column.revision && !this.publication.waiting(column) &&
      work.layers.some(layer => nearMeshHeight(layer, this.focus[1]))
  }

  private nextDepth() {
    if (!this.depth.size || this.depthIdle) return
    for (const column of this.desired) {
      const work = this.depth.get(column)
      if (!work || this.busy(column) || !this.depthVisible(column, work)) continue
      return { column, layers: work.layers.filter(layer => nearMeshHeight(layer, this.focus[1])) }
    }
    this.depthIdle = true
  }

  /** Populate adjacent data first so streaming does not rebuild the same visible seam repeatedly. */
  private nextColumn(canMesh: boolean, deadline: number): Column | undefined {
    for (const column of this.desired) {
      if (column.revision === column.meshed) continue
      if (!canMesh && this.distance(column) > 1 || this.busy(column)) continue
      const key = columnKey(column.x, column.z)
      if (!column.data) {
        const cached = this.terrainCache.get(key)
        if (!cached) return column
        this.world.acceptData(column.x, column.z, column.revision, cached.data, cached.oceanFloor, cached.sections)
        if (performance.now() >= deadline) return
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
