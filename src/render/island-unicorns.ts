import { Group, Raycaster } from 'three'
import { unicornPose } from '../game/unicorn-motion'
import { UnicornSnapshots } from '../game/unicorn-snapshots'
import type { Vec3 } from '../world/grid'
import { REACH } from '../world/raycast'
import { UnicornHabitats, type UnicornPasture, type UnicornVariant } from '../world/unicorn-habitats'
import type { World } from '../world/world'
import { createUnicornModel } from './unicorn-model'

const names: Record<UnicornVariant, string> = {
  alpine: 'Alpeneinhorn', steppe: 'Steppeneinhorn', grassland: 'Grasslandeinhorn', woodland: 'Waldeinhorn',
  summit: 'Gipfeleinhorn', snow: 'Schneeeinhorn',
}
const SEARCH_MARGIN = 8
type Animal = { pasture: UnicornPasture; model: ReturnType<typeof createUnicornModel> }

/** Present the local wildlife from the same pastures and island clock on every client. */
export class IslandUnicorns {
  readonly object = new Group()
  readonly snapshots = new UnicornSnapshots()
  private readonly animals = new Map<string, Animal>()
  private readonly resting = new Map<UnicornVariant, Animal['model'][]>()
  private readonly sight = new Raycaster()
  private world?: World
  private habitats?: UnicornHabitats
  private lastEye: Vec3 = [Infinity, Infinity, Infinity]
  private revision = -1
  private range = 0

  setWorld(world?: World) {
    if (this.world === world) return
    for (const { model } of this.animals.values()) model.dispose()
    this.animals.clear()
    for (const models of this.resting.values()) for (const model of models) model.dispose()
    this.resting.clear()
    this.snapshots.receive(0)
    this.world = world
    this.habitats = world && new UnicornHabitats(world)
    this.revision = -1
  }

  /** Reuse rigs within the island, bounded by the peak number of simultaneous pastures per species. */
  private sync(pastures: UnicornPasture[]) {
    const incoming = new Map(pastures.map(pasture => [pasture.id, pasture]))
    for (const [id, animal] of this.animals) {
      const next = incoming.get(id)
      const { variant } = animal.pasture
      if (next?.variant === variant) {
        animal.pasture = next
        incoming.delete(id)
        continue
      }
      animal.model.park()
      const models = this.resting.get(variant) ?? []
      models.push(animal.model)
      this.resting.set(variant, models)
      this.animals.delete(id)
    }
    for (const pasture of incoming.values()) {
      const model = this.resting.get(pasture.variant)?.pop() ?? createUnicornModel(pasture.variant)
      this.object.add(model.object)
      this.animals.set(pasture.id, { pasture, model })
    }
  }

  update(eye: Vec3, time: number, detailRange: number, visible: boolean) {
    this.object.visible = visible
    if (!visible || !this.world || !this.habitats) return
    const range = Math.min(64, detailRange)
    const [x, y, z] = eye
    if (this.world.voxelRevision !== this.revision || this.range !== range ||
      Math.hypot(x - this.lastEye[0], y - this.lastEye[1], z - this.lastEye[2]) >= SEARCH_MARGIN) {
      const search = range + SEARCH_MARGIN
      this.sync(this.habitats.nearby(x, z, search).filter(({ from }) => Math.abs(from[1] - y) <= search))
      this.lastEye = [...eye]
      this.revision = this.world.voxelRevision
      this.range = range
    }
    for (const { pasture, model } of this.animals.values()) {
      const { position, yaw, walk, graze, stride, gait, lookYaw } = this.snapshots.pose(pasture, time) ?? unicornPose(pasture, time)
      model.object.position.set(...position)
      model.object.visible = (x - position[0]) ** 2 + (y - position[1]) ** 2 + (z - position[2]) ** 2 <= range ** 2
      if (!model.object.visible) continue
      model.object.rotation.y = yaw
      model.pose(time + pasture.seed % 61, walk, graze, stride, gait, lookYaw)
    }
  }

  /** Identify the actual silhouette under the crosshair, up to the first block. */
  sighting(eye: Vec3, direction: Vec3, blockDistance = REACH) {
    if (!this.object.visible) return
    const ray = this.sight
    ray.ray.origin.set(...eye)
    ray.ray.direction.set(...direction)
    ray.far = Math.min(REACH, blockDistance)
    let nearest: UnicornVariant | undefined
    for (const { pasture, model: { object } } of this.animals.values()) {
      if (!object.visible || object.position.distanceToSquared(ray.ray.origin) > (ray.far + 4) ** 2) continue
      const hit = ray.intersectObject(object)[0]
      if (hit && hit.distance < ray.far) {
        ray.far = hit.distance
        nearest = pasture.variant
      }
    }
    return nearest && names[nearest]
  }
}
