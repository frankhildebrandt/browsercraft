import { BufferAttribute, BufferGeometry, Group, Mesh } from 'three'
import type { MeshLambertMaterial } from 'three'
import type { ConstructionMesh } from '../world/construction-overview'
import type { ConstructionReply, ConstructionRequest } from '../world/construction-overview.worker'
import { CONSTRUCTION_TILE, ConstructionTiles } from '../world/construction-tiles'
import { SIZE, columnKey } from '../world/grid'
import type { Vec3 } from '../world/grid'
import type { World } from '../world/world'

const JOB_INTERVAL = .035
const COLUMNS = CONSTRUCTION_TILE / SIZE
const FULL_DETAIL = (1 << COLUMNS ** 2) - 1

export class DistantConstructions {
  readonly object = new Group()
  private world?: World
  private tiles = new ConstructionTiles()
  private readonly dirty = new Map<string, number>()
  private readonly meshes = new Map<string, Mesh>()
  private readonly detailed = new Map<string, number>()
  private worker?: Worker
  private job?: string
  private failed = false
  private revision = 0
  private nextJob = 0

  constructor(private readonly palette: Uint8Array, private readonly material: MeshLambertMaterial) {}

  setSource(world?: World) {
    if (this.world?.onBlockDelta === this.track) this.world.onBlockDelta = undefined
    this.worker?.terminate()
    this.worker = undefined
    this.job = undefined
    this.failed = false
    this.nextJob = 0
    this.dirty.clear()
    this.detailed.clear()
    for (const key of this.meshes.keys()) this.remove(key)
    this.world = world
    if (world) world.onBlockDelta = this.track
    this.reload()
  }

  setColumn(x: number, z: number, drawn: boolean) {
    const tx = Math.floor(x / COLUMNS), tz = Math.floor(z / COLUMNS)
    const key = columnKey(tx, tz)
    const before = this.detailed.get(key) ?? 0
    const bit = 1 << ((z - tz * COLUMNS) * COLUMNS + x - tx * COLUMNS)
    const after = drawn ? before | bit : before & ~bit
    if (after) this.detailed.set(key, after)
    else this.detailed.delete(key)
    if ((before === FULL_DETAIL) === (after === FULL_DETAIL)) return
    for (const mesh of this.meshes.values()) {
      if (mesh.position.x === tx * CONSTRUCTION_TILE && mesh.position.z === tz * CONSTRUCTION_TILE) {
        mesh.visible = after !== FULL_DETAIL
      }
    }
  }

  /** Prioritize near edits without blocking normal chunk work or queuing duplicate jobs. */
  update(now: number, eye: Vec3) {
    if (!this.dirty.size || this.failed || this.job || now < this.nextJob) return
    let nearest = Infinity, key: string | undefined
    for (const candidate of this.dirty.keys()) {
      const coord = this.tiles.get(candidate)!.coord
      const distance = coord.reduce((sum, value, axis) => sum + ((value + .5) * CONSTRUCTION_TILE - eye[axis]) ** 2, 0)
      if (distance < nearest) {
        nearest = distance
        key = candidate
      }
    }
    if (key === undefined) return
    const tile = this.tiles.get(key)!
    const request = { coord: tile.coord, revision: this.dirty.get(key)!, cells: this.tiles.payload(tile) }
    try {
      const worker = this.worker ?? this.startWorker()
      this.job = key
      this.nextJob = now + JOB_INTERVAL
      worker.postMessage(request satisfies ConstructionRequest, [request.cells.buffer])
    } catch {
      this.stopWorker()
    }
  }

  private readonly track = (index?: number, block?: number) => {
    if (index === undefined) this.reload()
    else for (const key of this.tiles.set(index, block)) this.mark(key)
  }

  private reload() {
    this.tiles = new ConstructionTiles()
    for (const [index, block] of this.world?.constructionBlocks() ?? []) this.tiles.set(index, block)
    for (const key of this.dirty.keys()) {
      if (!this.tiles.get(key)) this.dirty.delete(key)
    }
    for (const key of this.meshes.keys()) {
      if (!this.tiles.get(key)) this.remove(key)
    }
    for (const key of this.tiles.keys()) this.mark(key)
  }

  private mark(key: string) {
    if (this.tiles.get(key)) this.dirty.set(key, ++this.revision)
    else {
      this.dirty.delete(key)
      this.remove(key)
    }
  }

  private startWorker() {
    const worker = new Worker(new URL('../world/construction-overview.worker.ts', import.meta.url), { type: 'module' })
    this.worker = worker
    worker.onmessage = ({ data }: MessageEvent<ConstructionReply>) => {
      if (this.worker !== worker) return
      const key = this.job
      this.job = undefined
      if (key === undefined || this.dirty.get(key) !== data.revision) return
      this.dirty.delete(key)
      this.remove(key)
      if (data.mesh.indices.length) this.install(key, this.tiles.get(key)!.coord, data.mesh)
    }
    worker.onerror = worker.onmessageerror = () => {
      if (this.worker === worker) this.stopWorker()
    }
    worker.postMessage({ palette: this.palette } satisfies ConstructionRequest)
    return worker
  }

  private stopWorker() {
    this.worker?.terminate()
    this.worker = undefined
    this.job = undefined
    this.failed = true
  }

  private install(key: string, [x, y, z]: Vec3, data: ConstructionMesh) {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(data.positions, 3))
    geometry.setAttribute('normal', new BufferAttribute(data.normals, 3))
    geometry.setAttribute('color', new BufferAttribute(data.colors, 3, true))
    geometry.setAttribute('constructionTile', new BufferAttribute(data.tiles, 1))
    geometry.setAttribute('constructionShade', new BufferAttribute(data.shades, 1, true))
    geometry.setIndex(new BufferAttribute(data.indices, 1))
    geometry.computeBoundingSphere()
    const mesh = new Mesh(geometry, this.material)
    mesh.position.set(x * CONSTRUCTION_TILE, y * CONSTRUCTION_TILE, z * CONSTRUCTION_TILE)
    mesh.visible = this.detailed.get(columnKey(x, z)) !== FULL_DETAIL
    this.meshes.set(key, mesh)
    this.object.add(mesh)
  }

  private remove(key: string) {
    const mesh = this.meshes.get(key)
    if (!mesh) return
    this.object.remove(mesh)
    mesh.geometry.dispose()
    this.meshes.delete(key)
  }
}
