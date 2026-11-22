import { expect, test } from 'vitest'
import { Session } from '../src/game/session'
import { OFFSHORE_GRACE } from '../src/game/offshore'
import { Block } from '../src/world/blocks'
import { MAX, MIN, SIZE, chunkOf, columnIndex, localOf } from '../src/world/grid'
import { OCEAN_FLOOR, WATERLINE } from '../src/world/ocean'
import { Terrain } from '../src/world/terrain'
import { World } from '../src/world/world'

test.each([[-1, 0, MIN], [1, 0, MAX], [0, -1, MIN], [0, 1, MAX]])(
  'the coast in direction %i / %i has dry sand and a submerged edge', (dx, dz, extreme) => {
    const terrain = new Terrain('Morgenbucht')
    const axis = (landward: number) => (extreme < 0 ? extreme + landward : extreme - landward)
    expect(terrain.surface(dx * Math.abs(extreme), dz * Math.abs(extreme))).toBe(OCEAN_FLOOR)
    const shore = Array.from({ length: 45 }, (_, landward) => dx ? [axis(landward), 0] : [0, axis(landward)])
    expect(shore.some(([x, z]) => {
      const height = terrain.surface(x, z)
      if (height <= WATERLINE) return false
      const data = terrain.generate(chunkOf(x), chunkOf(z))
      return data[columnIndex(localOf(x), height, localOf(z))] === Block.Sand
    })).toBe(true)
  },
)

test('open water continues without loaded chunks and exterior terrain cannot be built on', () => {
  const world = new World('ocean', 'seed')
  for (const [x, z] of [[MAX + 1, 0], [MIN - SIZE, MIN - SIZE], [50000, -79034]]) {
    expect(world.read(x, WATERLINE, z)).toBe(Block.Water)
    expect(world.read(x, WATERLINE + 1, z)).toBe(Block.Air)
    expect(world.read(x, OCEAN_FLOOR, z)).toBe(Block.Sand)
    expect(world.submerged(x + .25, WATERLINE + .5, z)).toBe(true)
    expect(world.set(x, WATERLINE + 2, z, Block.Boards)).toBe(false)
  }
  expect(world.columns.size).toBe(0)
})

test('offshore swimming has a grace period, damage and a recovery on return', () => {
  const survival = new Session('survival', 'Küste', 'seed', 'collect')
  survival.player.pose.position = [MAX + 2, WATERLINE + .4, 0]
  survival.stepOffshore(OFFSHORE_GRACE)
  expect(survival.offshore.health).toBe(100)
  survival.stepOffshore(4)
  expect(survival.offshore.health).toBe(70)
  survival.player.pose.position[1] = WATERLINE + 2
  survival.stepOffshore(6)
  expect(survival.offshore.health).toBe(70)
  survival.player.pose.position = [MAX - 5, WATERLINE + 5, 0]
  survival.stepOffshore(2)
  expect(survival.offshore.health).toBe(100)
  expect(survival.offshore.exposure).toBe(0)
})

test('free building is safe offshore and staying in the sea is lethal in collection mode', () => {
  const free = new Session('free', 'Küste', 'seed', 'free')
  const survival = new Session('survival', 'Küste', 'seed', 'collect')
  free.player.pose.position = survival.player.pose.position = [MIN - 3, WATERLINE - .5, 0]
  free.stepOffshore(30)
  survival.stepOffshore(30)
  expect(free.offshore.health).toBe(100)
  expect(survival.offshore.health).toBe(0)
})
