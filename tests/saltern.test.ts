import { expect, test } from 'vitest'
import { InteractionSystem } from '../src/game/interaction'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { seedHash } from '../src/world/noise'
import saltern from '../src/world/prefabs/island/definitions/regional/salzpfanne/terrace'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { waterStrength } from '../src/world/water-level'
import { World } from '../src/world/world'

const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]

test('salt terraces vary their bed counts and close both independently fed inlets', () => {
  const variants = Array.from({ length: 32 }, (_, i) => new IslandPrefab(saltern, [31, 48, -52],
    seedHash(`Solehof ${i}`), prefabPalette('salzpfanne', saltern, i), () => 46, undefined, i % 4))
  const values = (key: string) => new Set(variants.map(p => p.configuration.get(key)))
  expect(values('Solebecken')).toEqual(new Set([4, 5, 6]))
  expect(values('Beckenplan').size).toBe(3)
  expect(values('Salzhütten')).toEqual(new Set([2, 3, 4]))
  for (const p of variants) {
    const gate = 4 - p.length
    for (const x of [-4, 4]) {
      expect(p.writtenBlock(p.world(x, 1, gate))).toBe(Block.SalternValve)
      expect(p.writtenBlock(p.world(x, -1, gate))).toBe(Block.WindAshlar)
      expect(p.writtenBlock(p.world(x, -1, gate - 1))).toBe(Block.Water)
      expect(p.writtenBlock(p.world(x, -2, gate + 4))).toBe(Block.Air)
    }
    expect(p.chests).toHaveLength(2)
  }
})

test('opening one inlet fills its lower pan and leaves the other trough dry', () => {
  const seed = 'salzpfanne:Salzsieder 0~reich'
  const world = new World('saltern', seed, [], undefined, true, undefined, 1024, 'oval', 'salzpfanne')
  const p = world.terrain.prefabs.find(site => site.design === saltern)!
  expect(p).toBeDefined()
  for (let cz = chunkOf(p.minZ); cz <= chunkOf(p.maxZ); cz++) for (let cx = chunkOf(p.minX); cx <= chunkOf(p.maxX); cx++) {
    world.acceptData(cx, cz, world.request(cx, cz).revision, world.terrain.generate(cx, cz))
  }
  const gate = 4 - p.length
  const handle = p.world(4, 1, gate), other = p.world(-4, 1, gate)
  const target = p.world(4, -2, gate + 4), otherPan = p.world(-4, -2, gate + 4)
  const session = new Session(world.id, p.design.name, seed, 'collect', undefined, new IslandSimulation(world))
  session.player.teleport({ position: center(p.world(2, 1, gate)), yaw: (-1 - p.rotation) * Math.PI / 2, pitch: -.46 })
  const use = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {}, fireChanged: () => {} })
  for (let i = 0; i < 12; i++) world.water.advance(1 / 15)
  expect(waterStrength(world.voxelAt(...target))).toBe(0)
  use.step({ mine: false, place: true, force: false }, SIMULATION_STEP, handle)
  expect(world.baseAt(...handle)).toBe(Block.OpenSalternValve)
  expect(world.baseAt(...other)).toBe(Block.SalternValve)
  let wet = false
  for (let i = 0; i < 120; i++) {
    world.water.advance(1 / 15)
    wet ||= waterStrength(world.voxelAt(...target)) > 0
  }
  expect(wet).toBe(true)
  expect(waterStrength(world.voxelAt(...otherPan))).toBe(0)
  expect(p.chests.every(({ at }) => world.chests.hasItems(at))).toBe(true)
})
