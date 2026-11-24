import { expect, test } from 'vitest'
import { BlockPlacement } from '../src/game/interaction/block-placement'
import { INVENTORY_SIZE } from '../src/game/inventory'
import { Session } from '../src/game/session'
import type { BlockChange } from '../src/world/block-change'
import { Block } from '../src/world/block-ids'
import { AREA, SIZE } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import { raycast } from '../src/world/raycast'
import { leafLitter, seedForLeaves } from '../src/world/tree-seeds'

function load(session: Session) {
  const column = new Uint16Array(AREA * SIZE)
  column.fill(Block.Base, 0, AREA)
  column.fill(Block.Earth, AREA, AREA * 2)
  session.world.acceptData(0, 0, session.world.request(0, 0).revision, column)
}

test('fallen palm leaves keep their seeds through reload and collect as a complete bundle', () => {
  const session = new Session('leaf-drops', 'Palmenhain', 'Partikel', 'collect')
  load(session)
  const cells: Vec3[] = []
  for (let x = 3; x < 13; x++) for (let z = 4; z < 7; z++) {
    session.world.set(x, 3, z, Block.PalmLeaves)
    expect(session.world.dropBlock([x, 3, z], [x, 2, z])).toBe(true)
    cells.push([x, 2, z])
  }
  expect(cells.every(cell => leafLitter.has(session.world.read(...cell)))).toBe(true)
  expect(cells.some(cell => leafLitter.get(session.world.read(...cell))?.seeds === 0)).toBe(true)
  const cell = cells.find(cell => leafLitter.get(session.world.read(...cell))?.seeds)!
  expect(cell).toBeDefined()

  const restored = new Session(session.id, session.name, session.seed, session.mode, session.snapshot())
  load(restored)
  const hit = raycast([cell[0] + .5, 4, cell[2] + .5], [0, -1, 0], restored.world.read)!
  const { seed } = leafLitter.get(hit.block)!
  expect(seed.kind).toBe('palm')
  for (const other of cells) if (other !== cell) restored.world.collectLeafLitter(...other)
  const slots = Array.from({ length: INVENTORY_SIZE }, () => ({ id: Block.Stone, count: 50 }))
  restored.inventory.restore([null, ...slots.slice(1)])
  restored.player.teleport({ position: [cell[0] + .5, 2, 11], yaw: 0, pitch: 0 })
  expect(restored.leafPickups.advance(.12)).toBeUndefined()
  restored.player.teleport({ position: [cell[0] + .5, 2, cell[2] + .5], yaw: 0, pitch: 0 })
  expect(restored.leafPickups.advance(.12)).toBe('full')
  expect(restored.world.read(...cell)).toBe(hit.block)
  expect(restored.inventory.count(Block.PalmLeaves)).toBe(0)

  restored.inventory.restore(Array(INVENTORY_SIZE).fill(null))
  const changes: BlockChange[] = []
  restored.world.onBlockChange = change => changes.push(change)
  expect(restored.leafPickups.advance(1.1)).toMatchObject({ bundle: { seed, count: 1, seeds: 1 } })
  expect(changes).toEqual([{ kind: 'pickup', cell, block: Block.Air }])
  expect(restored.world.read(...cell)).toBe(Block.Air)
  expect(restored.inventory.count(Block.PalmLeaves)).toBe(1)
  expect(restored.inventory.count(seed.id)).toBe(1)
})

test('automatic pickups reach three blocks along the ground and respect solid obstacles', () => {
  const session = new Session('pickup-range', 'Palmenhain', 'Partikel', 'collect')
  load(session)
  const { world, player, leafPickups } = session
  const { litter } = seedForLeaves(Block.PalmLeaves, 'suedsee')!
  player.teleport({ position: [8.5, 2, 8.5], yaw: 0, pitch: 0 })
  expect(world.set(11, 2, 8, litter)).toBe(true)
  expect(world.set(11, 2, 9, litter)).toBe(true)
  expect(world.set(8, 2, 10, Block.Stone)).toBe(true)
  expect(world.set(8, 2, 11, litter)).toBe(true)

  expect(leafPickups.advance(.12)).toBeTruthy()
  expect(leafPickups.advance(.12)).toBeUndefined()
  expect(world.read(11, 2, 8)).toBe(Block.Air)
  expect(world.read(11, 2, 9)).toBe(litter)
  expect(world.read(8, 2, 11)).toBe(litter)

  expect(world.set(8, 2, 10, Block.Air)).toBe(true)
  expect(leafPickups.advance(.12)).toBeTruthy()
  expect(session.inventory.count(Block.PalmLeaves)).toBe(2)
})

test('successive leaf drops spread out or keep their contents in a single sprite', () => {
  const session = new Session('leaf-landing', 'Palmenhain', 'Partikel', 'collect')
  load(session)
  const { world } = session
  const seed = seedForLeaves(Block.PalmLeaves, 'suedsee')!
  const resting: Vec3 = [8, 2, 8]
  const falling: Vec3 = [8, 4, 8]
  const near: Vec3 = [8, 3, 8]
  world.set(...resting, seed.litter + 1)
  world.set(...falling, seed.litter + 1)
  expect(world.dropBlock(falling, near)).toBe(true)
  expect(world.read(...near)).toBe(Block.Air)
  expect(leafLitter.get(world.read(7, 2, 8))).toMatchObject({ count: 1, seeds: 1 })

  for (const [x, z] of [[7, 8], [9, 8], [8, 7], [8, 9]]) world.set(x, 2, z, Block.Stone)
  world.set(...falling, seed.litter + 1)
  expect(world.dropBlock(falling, near)).toBe(true)
  expect(world.read(...near)).toBe(Block.Air)
  expect(leafLitter.get(world.read(...resting))).toMatchObject({ count: 2, seeds: 2 })
  session.player.teleport({ position: [8.5, 2, 8.5], yaw: 0, pitch: 0 })
  expect(session.leafPickups.advance(.1)).toBeTruthy()
  expect(session.inventory.count(seed.id)).toBe(2)
  expect(session.inventory.count(seed.leaves)).toBe(2)
})

test('a planted seed saves its stage and grows its own species once there is room', () => {
  const session = new Session('tree-growth', 'Pflanzwiese', 'Ahornhain', 'collect')
  load(session)
  const seed = seedForLeaves(Block.MapleLeaves, 'temperate')!
  const placement = new BlockPlacement(session, { notice() {} })
  session.inventory.add(seed.id, 1)
  const cell: Vec3 = [8, 2, 8]
  session.world.set(8, 1, 8, Block.Stone)
  expect(placement.apply({ cell, block: seed.id })).toBe(false)
  expect(session.inventory.count(seed.id)).toBe(1)
  session.world.set(8, 1, 8, Block.Earth)
  expect(placement.apply({ cell, block: seed.id })).toBe(true)
  expect(session.inventory.count(seed.id)).toBe(0)
  const changes: BlockChange[] = []
  session.world.onBlockChange = change => changes.push(change)
  expect(session.island.advance(12, () => false).changed).toBe(true)
  expect(session.world.read(...cell)).toBe(seed.id + 1)
  expect(changes).toEqual([{ kind: 'growth', cell, block: seed.id + 1 }])

  const restored = new Session(session.id, session.name, session.seed, session.mode, session.snapshot())
  load(restored)
  expect(restored.world.read(...cell)).toBe(seed.id + 1)
  restored.world.set(8, 3, 8, Block.Boards)
  restored.island.advance(12, () => false)
  restored.island.advance(12, () => false)
  expect(restored.world.read(...cell)).toBe(seed.id + 2)
  expect(restored.world.read(8, 3, 8)).toBe(Block.Boards)
  restored.world.set(8, 3, 8, Block.Air)
  const mature: BlockChange[] = []
  restored.world.onBlockChange = change => {
    if (change.kind !== 'growth') return
    mature.push(change)
    expect(restored.world.read(...cell)).toBe(Block.MapleLog)
    expect(restored.world.columns.get('0,0')?.data?.includes(Block.MapleLeaves)).toBe(true)
  }
  restored.island.advance(1, () => false)
  expect(mature).toContainEqual({ kind: 'growth', cell, block: Block.MapleLog })
})
