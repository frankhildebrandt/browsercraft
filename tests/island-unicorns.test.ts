import { SkinnedMesh } from 'three'
import { expect, test, vi } from 'vitest'
import { unicornPose } from '../src/game/unicorn-motion'
import { unicornSample } from '../src/game/unicorn-snapshots'
import { IslandUnicorns } from '../src/render/island-unicorns'
import { Block } from '../src/world/block-ids'
import { AREA, SIZE, type Vec3 } from '../src/world/grid'
import { UnicornHabitats } from '../src/world/unicorn-habitats'
import { World } from '../src/world/world'

test('a streamed pasture animates, identifies the visible animal and releases it on island changes', () => {
  const world = new World('wildlife', 'temperate:Sommergras~wild', [], undefined, false, undefined, 256)
  const wildlife = new IslandUnicorns()
  wildlife.setWorld(world)
  const eye: Vec3 = [16, 43, 16]
  wildlife.update(eye, 10, 64, true)
  expect(wildlife.object.children).toHaveLength(0)
  for (let cz = 0; cz < 2; cz++) for (let cx = 0; cx < 2; cx++) {
    const column = world.request(cx, cz)
    const grass = new Uint16Array(AREA * 43)
    grass.fill(Block.Meadow, 42 * AREA)
    world.acceptData(cx, cz, column.revision, grass, null, new Map())
  }
  wildlife.update(eye, 10, 64, true)
  expect(wildlife.object.children).toHaveLength(1)
  const animal = wildlife.object.children[0]
  wildlife.object.updateMatrixWorld(true)
  const { x, y, z } = animal.position
  const view: Vec3 = [x + 3, y + 1.15, z]
  expect(wildlife.sighting(view, [-1, 0, 0])).toBe('Grasslandeinhorn')
  expect(wildlife.sighting(view, [-1, 0, 0], .5)).toBeUndefined()
  expect(wildlife.sighting(view, [1, 0, 0])).toBeUndefined()
  const mesh = animal.children[0] as SkinnedMesh
  const previous = mesh.skeleton
  const dispose = vi.spyOn(previous, 'dispose')
  wildlife.update([x + 200, y, z], 10, 64, true)
  expect(animal.parent).toBeNull()
  expect(wildlife.sighting(view, [-1, 0, 0])).toBeUndefined()
  expect(dispose).toHaveBeenCalledOnce()
  expect(mesh.skeleton).not.toBe(previous)
  expect(mesh.skeleton.bones[0]).toBe(previous.bones[0])
  const releaseActive = vi.spyOn(mesh.skeleton, 'dispose')
  wildlife.update(eye, 10, 64, true)
  expect(wildlife.object.children[0]).toBe(animal)
  const [pasture] = new UnicornHabitats(world).nearby(eye[0], eye[2], 64)
  const curious = { ...unicornPose(pasture, 10), position: pasture.to, yaw: 1.2, lookYaw: .4 }
  wildlife.snapshots.receive(10, [unicornSample(pasture, curious)])
  wildlife.update(view, 10, 64, true)
  expect(animal.position.toArray()).toEqual(curious.position)
  expect(animal.rotation.y).toBeCloseTo(curious.yaw)
  wildlife.update(view, 11, 64, false)
  expect(wildlife.sighting(view, [-1, 0, 0])).toBeUndefined()
  wildlife.setWorld(undefined)
  expect(releaseActive).toHaveBeenCalledOnce()
  expect(wildlife.object.children).toHaveLength(0)
  wildlife.setWorld(world)
  wildlife.update(eye, 10, 64, true)
  expect(wildlife.object.children[0].position.toArray()).toEqual([x, y, z])
  const positions = new Set<string>()
  for (let time = 10; time < 40; time += 2) {
    wildlife.update(eye, time, 64, true)
    positions.add(wildlife.object.children[0].position.toArray().join(','))
  }
  expect(positions.size).toBeGreaterThan(2)
  const returned = wildlife.object.children[0].children[0] as SkinnedMesh
  world.remove(Math.floor(x / SIZE), Math.floor(z / SIZE))
  wildlife.update(eye, 40, 64, true)
  expect(wildlife.object.children).toHaveLength(0)
  const release = vi.spyOn(returned.skeleton, 'dispose')
  wildlife.setWorld(undefined)
  expect(release).toHaveBeenCalledOnce()
  expect(wildlife.sighting(view, [-1, 0, 0])).toBeUndefined()
})

test('pasture changes reuse only matching rigs and keep the pool bounded by simultaneous animals', () => {
  const world = new World('wildlife', 'temperate:Sommergras~wild', [], undefined, false, undefined, 256)
  const wildlife = new IslandUnicorns()
  const pasture = (id: string, variant: 'snow' | 'grassland') =>
    ({ id, variant, seed: 1, from: [0, 43, 0] as Vec3, to: [4, 43, 0] as Vec3 })
  const nearby = vi.spyOn(UnicornHabitats.prototype, 'nearby')
  try {
    wildlife.setWorld(world)
    nearby.mockReturnValue([pasture('a', 'grassland'), pasture('b', 'grassland'), pasture('c', 'snow')])
    wildlife.update([0, 43, 0], 1, 64, true)
    const [first, second, snow] = wildlife.object.children
    nearby.mockReturnValue([pasture('a', 'snow'), pasture('d', 'grassland')])
    wildlife.update([8, 43, 0], 2, 64, true)
    expect(wildlife.object.children[0]).toBe(snow)
    expect(wildlife.object.children).toHaveLength(2)
    nearby.mockReturnValue([pasture('e', 'grassland'), pasture('f', 'grassland')])
    wildlife.update([16, 43, 0], 3, 64, true)
    expect(wildlife.object.children.map(item => item.id).sort()).toEqual([first.id, second.id].sort())
    expect(snow.parent).toBeNull()
  } finally {
    nearby.mockRestore()
    wildlife.setWorld(undefined)
  }
})
