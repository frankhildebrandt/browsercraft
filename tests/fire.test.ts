import { expect, test } from 'vitest'
import { IDBFactory } from 'fake-indexeddb'
import { Session } from '../src/game/session'
import { makeRecord } from '../src/save/save-record'
import { SaveService } from '../src/save/save-service'
import { Block } from '../src/world/blocks'
import { AREA, HEIGHT } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'

function load(session: Session, x: number) {
  const column = session.world.request(x, 0)
  session.world.acceptData(x, 0, column.revision, new Uint16Array(AREA * HEIGHT))
}

test('fire spreads across a chunk seam to wooden blocks and burns them away', () => {
  const session = new Session('fire', 'Feuerprobe', 'Test', 'collect')
  load(session, -1)
  load(session, 0)
  const log: Vec3 = [-1, 20, 0]
  const boards: Vec3 = [0, 20, 0]
  session.world.set(...log, Block.Log)
  session.world.set(...boards, Block.Boards)
  session.world.set(1, 20, 0, Block.Bench)
  session.world.set(2, 20, 0, Block.Leaves)
  session.world.set(3, 20, 0, Block.Stone)
  expect(session.fire.light(log)).toBe(true)
  session.fire.advance(6)
  expect(session.fire.has(boards)).toBe(true)
  session.fire.advance(40)
  for (let x = -1; x <= 2; x++) expect(session.world.read(x, 20, 0)).toBe(Block.Air)
  expect(session.world.read(3, 20, 0)).toBe(Block.Stone)
})

test('a lit campfire survives saving and can be extinguished by water', async () => {
  const service = new SaveService(new IDBFactory())
  const session = new Session('hearth', 'Lagerfeuer', 'Test', 'free')
  load(session, 0)
  const hearth: Vec3 = [1, 20, 0]
  session.world.set(...hearth, Block.Campfire)
  session.world.set(2, 20, 0, Block.Boards)
  expect(session.fire.light(hearth)).toBe(true)
  session.fire.advance(45)
  expect(session.fire.has(hearth)).toBe(true)
  expect(session.world.read(2, 20, 0)).toBe(Block.Boards)
  await service.put(makeRecord(session.snapshot(), 1), 0)
  const saved = await service.load(session.id)
  const restored = new Session(saved.id, saved.name, saved.seed, saved.mode, saved)
  load(restored, 0)
  expect(restored.fire.has(hearth)).toBe(true)
  restored.world.set(0, 20, 0, Block.Water)
  restored.fire.advance(1)
  expect(restored.fire.has(hearth)).toBe(false)
  expect(restored.world.read(...hearth)).toBe(Block.Campfire)
  expect(restored.fire.light(hearth)).toBe(false)
})
