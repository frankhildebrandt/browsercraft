import { expect, test } from 'vitest'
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
  const [pasture] = new UnicornHabitats(world).nearby(eye[0], eye[2], 64)
  const curious = { ...unicornPose(pasture, 10), position: pasture.to, yaw: 1.2, lookYaw: .4 }
  wildlife.snapshots.receive(10, [unicornSample(pasture, curious)])
  wildlife.update(view, 10, 64, true)
  expect(animal.position.toArray()).toEqual(curious.position)
  expect(animal.rotation.y).toBeCloseTo(curious.yaw)
  wildlife.update(view, 11, 64, false)
  expect(wildlife.sighting(view, [-1, 0, 0])).toBeUndefined()
  wildlife.setWorld(undefined)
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
  world.remove(Math.floor(x / SIZE), Math.floor(z / SIZE))
  wildlife.update(eye, 40, 64, true)
  expect(wildlife.object.children).toHaveLength(0)
  wildlife.setWorld(undefined)
  expect(wildlife.sighting(view, [-1, 0, 0])).toBeUndefined()
})
