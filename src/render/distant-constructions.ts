import { BufferAttribute, BufferGeometry, Group, Mesh } from 'three'
import type { MeshLambertMaterial } from 'three'
import type { ConstructionMesh } from '../world/construction-overview'
import type { ConstructionReply, ConstructionRequest } from '../world/construction-overview.worker'
import { CONSTRUCTION_TILE, ConstructionTiles } from '../world/construction-tiles'
import { SIZE, cellCoordinates } from '../world/grid'
import type { Vec3 } from '../world/grid'
import type { World } from '../world/world'
import type { AlpineRockPalette } from './alpine-rock-palette'
import type { DetailRange } from './detail-range'
import type { LodCoverage } from './lod-coverage'

const JOB_INTERVAL = .035

export class DistantConstructions {
  readonly object = new Group()
  private world?: World
  private tiles = new ConstructionTiles()
  private readonly dirty = new Map<string, number>()
  private readonly meshes = new Map<string, Mesh>()
  private worker?: Worker
  private job?: string
  private failed = false
  private revision = 0
  private nextJob = 0

  constructor(private readonly rock: AlpineRockPalette, private readonly material: MeshLambertMaterial,
    private readonly detail: DetailRange, private readonly coverage: LodCoverage) {}

  setSource(world?: World) {
    if (this.world?.onBlockDelta === this.track) this.world.onBlockDelta = undefined
    this.worker?.terminate()
    this.worker = undefined
    this.job = undefined
    this.failed = false
    this.nextJob = 0
    this.dirty.clear()
    for (const key of this.meshes.keys()) this.remove(key)
    this.world = world
    if (world) world.onBlockDelta = this.track
    this.reload()
  }

  /** Prioritize near edits without blocking normal chunk work or queuing duplicate jobs. */
  update(now: number, eye: Vec3, coverageChanged: boolean) {
    if (coverageChanged) for (const mesh of this.meshes.values()) this.updateVisibility(mesh)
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
    else for (const key of this.tiles.set(index, block ?? this.world?.generatedConstructionAt(index))) this.mark(key)
  }

  reload() {
    const world = this.world
    const layout = world?.generatedPrefabBlocks()
    this.tiles = new ConstructionTiles(layout)
    if (world) {
      for (const [index, id] of world.dock.constructionBlocks()) {
        if (layout?.get(index) === undefined) this.tiles.set(index, id)
      }
      for (const [index, id] of world.blockEdits()) {
        if (world.dock.voxel(...cellCoordinates(index)) === undefined) this.tiles.set(index, id)
      }
    }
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
    worker.postMessage({ palette: this.rock.forBiome(this.world?.terrain.biome) } satisfies ConstructionRequest)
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
    this.updateVisibility(mesh)
    this.meshes.set(key, mesh)
    this.object.add(mesh)
  }

  private updateVisibility(mesh: Mesh) {
    const { x, y, z } = mesh.position
    mesh.visible = !(this.detail.containsCube(x, y, z, CONSTRUCTION_TILE) &&
      this.coverage.covers(x / SIZE, z / SIZE, CONSTRUCTION_TILE / SIZE))
  }

  private remove(key: string) {
    const mesh = this.meshes.get(key)
    if (!mesh) return
    this.object.remove(mesh)
    mesh.geometry.dispose()
    this.meshes.delete(key)
  }
}
