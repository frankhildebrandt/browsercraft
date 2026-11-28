import { expect, test } from 'vitest'
import { BlockMining } from '../src/game/interaction/block-mining'
import { BlockPlacement } from '../src/game/interaction/block-placement'
import { Session } from '../src/game/session'
import { Block } from '../src/world/block-ids'
import { AREA, SURFACE_HEIGHT } from '../src/world/grid'
import type { Hit } from '../src/world/raycast'

test.each([false, true])('a bed crosses a chunk edge and returns one item when mined (head=%s)', head => {
  const session = new Session('test', 'Bett', 'Kiesel', 'collect')
  const { world, inventory } = session
  for (const z of [-1, 0]) world.acceptData(0, z, world.request(0, z).revision, new Uint16Array(SURFACE_HEIGHT * AREA))
  session.player.teleport({ position: [1.5, 30, 3.5], yaw: 0, pitch: 0 })
  inventory.add(Block.Bed, 1)
  const feedback = { notice() {}, changed() {} }
  const placement = new BlockPlacement(session, feedback)
  const hit: Hit = { block: Block.Stone, cell: [1, 30, 0], adjacent: [1, 31, 0], face: [0, 1, 0], height: 1, distance: 3 }
  const plan = placement.plan(hit)
  world.set(1, 31, -1, Block.Stone)
  expect(placement.apply(plan)).toBe(false)
  expect(world.read(1, 31, 0)).toBe(Block.Air)
  expect(inventory.count(Block.Bed)).toBe(1)
  world.set(1, 31, -1, Block.Air)
  expect(placement.apply(plan)).toBe(true)
  expect(world.read(1, 31, 0)).toBe(Block.Bed + 2)
  expect(world.read(1, 31, -1)).toBe(Block.Bed + 6)
  expect(inventory.count(Block.Bed)).toBe(0)
  const mining = new BlockMining(session, feedback)
  expect(mining.advance({ ...hit, cell: [1, 31, head ? -1 : 0], block: Block.Bed + (head ? 6 : 2) }, 2)).toBe(true)
  expect(world.read(1, 31, -1)).toBe(Block.Air)
  expect(world.read(1, 31, 0)).toBe(Block.Air)
  expect(inventory.count(Block.Bed)).toBe(1)
})

test('a bed stays level on one support and falls as a pair when it is removed', () => {
  const { world } = new Session('test', 'Bett', 'Kiesel', 'free')
  world.acceptData(0, 0, world.request(0, 0).revision, new Uint16Array(SURFACE_HEIGHT * AREA))
  world.set(4, 8, 4, Block.Bed)
  world.set(4, 7, 5, Block.Stone)
  expect(world.dropBlock([4, 8, 4], [4, 7, 4])).toBe(false)
  world.set(4, 7, 5, Block.Air)
  expect(world.dropBlock([4, 8, 5], [4, 7, 5])).toBe(true)
  expect(world.read(4, 7, 4)).toBe(Block.Bed)
  expect(world.read(4, 7, 5)).toBe(Block.Bed + 4)
  expect(world.read(4, 8, 4)).toBe(Block.Air)
  expect(world.read(4, 8, 5)).toBe(Block.Air)
})
