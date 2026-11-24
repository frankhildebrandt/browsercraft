import { expect, test } from 'vitest'
import { InteractionSystem } from '../src/game/interaction'
import { IslandSimulation, SIMULATION_STEP } from '../src/game/island-simulation'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { chunkOf, type Vec3 } from '../src/world/grid'
import { seedHash } from '../src/world/noise'
import mesa from '../src/world/prefabs/island/definitions/regional/tafelkrone/terrace'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { World } from '../src/world/world'

const center = ([x, y, z]: Vec3): Vec3 => [x + .5, y, z + .5]

test('the cliff camp varies its protected rooms and the size of its bridge', () => {
  const sites = Array.from({ length: 36 }, (_, i) => new IslandPrefab(mesa, [23, 72, -52],
    seedHash(`Rotkante ${i}`), prefabPalette('tafelkrone', mesa, i), () => 70, undefined, i % 4))
  const values = (key: string) => new Set(sites.map(p => p.configuration.get(key)))
  expect(values('Felskammern')).toEqual(new Set([2, 3, 4]))
  expect(values('Brückenweite')).toEqual(new Set([3, 4, 5]))
  expect(values('Kantenplan').size).toBe(3)
  for (const p of sites) {
    const span = Number(p.configuration.get('Brückenweite'))
    const depth = Number(p.configuration.get('Schluchttiefe'))
    const doors = Array.from({ length: 17 }, (_, i) => i - 8).filter(x =>
      p.writtenBlock(p.world(x, 3, 4 - p.length)) === Block.CarvedKeystone)
    expect(doors).toHaveLength(Number(p.configuration.get('Felskammern')))
    expect(p.chests).toHaveLength(2)
    expect(p.writtenBlock(p.world(0, 1, 2))).toBe(Block.CliffWinch + (span - 3) * 8 + (p.rotation + 2) % 4)
    for (let step = 1; step <= span; step++) {
      expect(p.writtenBlock(p.world(0, 0, 2 - step))).toBe(Block.Air)
      expect(p.writtenBlock(p.world(0, -depth, 2 - step))).toBe(Block.SandstoneAshlar)
    }
  }
})

test('a blocked bridge leaves the whole span folded, then deploys and supports a player crossing', () => {
  const seed = 'tafelkrone:Rotkante 0~reich'
  const world = new World('mesa-terraces', seed, [], undefined, true, undefined, 1024, 'oval', 'tafelkrone')
  const p = world.terrain.prefabs.find(site => site.design === mesa)!
  expect(p).toBeDefined()
  for (let cz = chunkOf(p.minZ); cz <= chunkOf(p.maxZ); cz++) for (let cx = chunkOf(p.minX); cx <= chunkOf(p.maxX); cx++) {
    world.acceptData(cx, cz, world.request(cx, cz).revision, world.terrain.generate(cx, cz))
  }
  const span = Number(p.configuration.get('Brückenweite'))
  const winch = p.world(0, 1, 2), original = world.baseAt(...winch)
  const tile = p.world(1, 0, 1)
  const elsewhere = p.world(-1, 0, 1)
  const session = new Session(world.id, mesa.name, seed, 'collect', undefined, new IslandSimulation(world))
  const yaw = -p.rotation * Math.PI / 2
  session.player.teleport({ position: center(p.world(0, 1, 4)), yaw, pitch: -.43 })
  const interaction = new InteractionSystem(session, { notice: () => {}, useStation: () => {}, changed: () => {}, fireChanged: () => {} })
  const use = () => interaction.step({ mine: false, place: true, interact: true, force: false }, .25, winch)
  expect(world.set(...tile, Block.Stone)).toBe(true)
  use()
  expect(world.baseAt(...winch)).toBe(original)
  expect(world.baseAt(...elsewhere)).toBe(Block.Air)
  expect(world.set(...tile, Block.Air)).toBe(true)
  use()
  expect(world.baseAt(...winch)).toBe(original + 4)
  for (let step = 1; step <= span; step++) {
    for (const x of [-2, -1, 0, 1, 2]) expect(world.baseAt(...p.world(x, 0, 2 - step))).toBe(Block.LarchBoards)
    for (const x of [-2, 2]) expect(world.baseAt(...p.world(x, 1, 2 - step))).toBe(Block.RidgeRope)
  }

  session.player.teleport({ position: center(p.world(1, 1, 3)), yaw, pitch: 0 })
  const target = center(p.world(1, 1, -span))
  const distance = () => Math.hypot(target[0] - session.player.pose.position[0], target[2] - session.player.pose.position[2])
  for (let tick = 0; tick < 240 && distance() > .25; tick++) {
    session.player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  }
  expect(distance()).toBeLessThan(.42)
  expect(session.player.pose.position[1]).toBeCloseTo(target[1], 1)

  const recovery = p.width - 2, depth = Number(p.configuration.get('Schluchttiefe'))
  session.player.teleport({ position: center(p.world(recovery, 1 - depth, 0)), yaw: yaw + Math.PI, pitch: 0 })
  const bank = center(p.world(recovery, 1, 2))
  const nearBank = () => Math.hypot(bank[0] - session.player.pose.position[0], bank[2] - session.player.pose.position[2]) < .28
  for (let tick = 0; tick < 240 && !nearBank(); tick++) {
    session.player.step({ forward: 1, strafe: 0, jump: false, descend: false, fast: false }, SIMULATION_STEP)
  }
  expect(nearBank()).toBe(true)
  expect(session.player.pose.position[1]).toBeCloseTo(bank[1], 1)
  expect(p.chests.every(({ at }) => world.chests.hasItems(at))).toBe(true)
})
