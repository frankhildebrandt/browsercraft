import { expect, test } from 'vitest'
import { InteractionSystem } from '../src/game/interaction'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { seedHash } from '../src/world/noise'
import summit from '../src/world/prefabs/island/definitions/mountain/landmarks/gipfelwarte'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { skyExposure } from '../src/world/skylight'
import { World } from '../src/world/world'

const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]

test('the summit observatory changes its dome and exhibition rooms independently', () => {
  const sites = Array.from({ length: 40 }, (_, i) => new IslandPrefab(summit, [24, 114, 39],
    seedHash(`Sternwarte ${i}`), prefabPalette(i % 2 ? 'alpen' : 'marmorkarst', summit, i), () => 113, undefined, i % 4))
  const values = (key: string) => new Set(sites.map(p => p.configuration.get(key)))
  expect(values('Kuppelradius')).toEqual(new Set([5, 6, 7]))
  expect(values('Fachräume')).toEqual(new Set([2, 3, 4]))
  expect(values('Flügelplan').size).toBe(3)
  expect(values('Kuppelspalt').size).toBe(3)
  for (const p of sites) {
    const z = 6 - p.length
    const radius = Number(p.configuration.get('Kuppelradius'))
    const doors = [-9, 9].flatMap(x => [3, 9].map(n => p.writtenBlock(p.world(x - Math.sign(x) * 2, 3, n))))
    expect(doors.filter(block => block === Block.CarvedKeystone)).toHaveLength(Number(p.configuration.get('Fachräume')))
    expect(p.chests).toHaveLength(2)
    expect(p.writtenBlock(p.world(0, 7 + radius - 1, z))).toBe(Block.TinPlate)
    expect(p.writtenBlock(p.world(0, 4, z + radius))).toBe(Block.Air)
  }
})

test.each([['alpen', 34], ['marmorkarst', 0], ['marmorkarst', 5]] as const)(
  'the player reaches the telescope and opens the dome in %s on seed %i', (biome, index) => {
  const seed = `${biome}:Himmelskuppel ${index}~reich`
  const world = new World('summit-observatory', seed, [], undefined, true, undefined, 768, 'oval', biome)
  const p = world.terrain.prefabs.find(site => site.design === summit)!
  expect(p).toBeDefined()
  for (let cz = chunkOf(p.minZ); cz <= chunkOf(p.maxZ); cz++) for (let cx = chunkOf(p.minX); cx <= chunkOf(p.maxX); cx++) {
    world.acceptData(cx, cz, world.request(cx, cz).revision, world.terrain.generate(cx, cz))
  }
  const z = 6 - p.length
  const radius = Number(p.configuration.get('Kuppelradius'))
  const stair = Number(p.configuration.get('Treppenachse'))
  const session = new Session(world.id, p.design.name, seed, 'collect', undefined, new IslandSimulation(world))
  const yaw = -p.rotation * Math.PI / 2
  session.player.teleport({ position: center(p.world(stair, 1, z + radius + 5)), yaw, pitch: 0 })
  const target = center(p.world(stair, 4, z + radius - 1))
  const reached = () => Math.hypot(target[0] - session.player.pose.position[0], target[2] - session.player.pose.position[2]) < .3
  for (let tick = 0; tick < 220 && !reached(); tick++) {
    session.player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  }
  expect(reached()).toBe(true)
  expect(session.player.pose.position[1]).toBeCloseTo(target[1], 1)

  const reel = p.world(0, 4, z), top = p.world(0, 7 + radius - 1, z)
  const light = () => skyExposure(world.skyColumn(top[0], top[2]), top[1] - .1)
  const closed = world.baseAt(...reel)
  const system = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {}, fireChanged: () => {} })
  const use = () => system.step({ mine: false, place: true, interact: true, force: false }, .25, reel)
  session.player.teleport({ position: center(p.world(0, 4, z + 2)), yaw, pitch: -.43 })
  expect(light()).toBe(0)
  use()
  expect(world.baseAt(...top)).toBe(Block.Air)
  expect(world.baseAt(...reel)).not.toBe(closed)
  expect(light()).toBe(1)
  use()
  expect(world.baseAt(...top)).toBe(Block.TinPlate)
  expect(world.baseAt(...reel)).toBe(closed)
  expect(light()).toBe(0)
  expect(p.chests.every(({ at }) => world.chests.hasItems(at))).toBe(true)
})
