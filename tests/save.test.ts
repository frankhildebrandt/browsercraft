import { IDBFactory } from 'fake-indexeddb'
import { expect, test } from 'vitest'
import { SaveService } from '../src/save/save-service'
import { makeRecord } from '../src/save/save-record'
import { Session } from '../src/game/session'
import { Block, Item } from '../src/world/blocks'

test('a creative tool assignment survives saving and reloading', async () => {
  const service = new SaveService(new IDBFactory())
  const original = new Session('tools', 'Werkzeugprobe', 'Test', 'free')
  expect(original.assign(7, Item.Hoe)).toBe(true)
  await service.put(makeRecord(original.snapshot(), 1), 0)
  const stored = await service.load(original.id)
  const restored = new Session(stored.id, stored.name, stored.seed, stored.mode, stored)
  expect(restored.selectedId).toBe(Item.Hoe)
})

test('a committed save restores air deltas and their matching inventory gain', async () => {
  const indexedDB = new IDBFactory()
  const service = new SaveService(indexedDB)
  const original = new Session('test-world', 'Morgenbucht', 'Test', 'collect')
  const world = original.world
  const column = world.request(-1, 0)
  world.acceptData(-1, 0, column.revision, world.terrain.generate(-1, 0))
  const ground = world.terrain.surface(-1, 0)
  expect(world.set(-1, ground, 0, Block.Air)).toBe(true)
  original.inventory.add(Block.Earth, 1)
  original.inventory.add(Item.Shovel, 1)
  expect(world.set(-1, ground, 1, Block.TilledEarth)).toBe(true)
  original.player.look(12, -14, .002)
  original.tutorial = 2
  await service.put(makeRecord(original.snapshot(), 1), 0)

  const stored = await new SaveService(indexedDB).load(original.id)
  const restored = new Session(stored.id, stored.name, stored.seed, stored.mode, stored)
  const target = restored.world.request(-1, 0)
  restored.world.acceptData(-1, 0, target.revision, restored.world.terrain.generate(-1, 0))
  expect(restored.world.read(-1, ground, 0)).toBe(Block.Air)
  expect(restored.inventory.count(Block.Earth)).toBe(1)
  expect(restored.inventory.count(Item.Shovel)).toBe(1)
  expect(restored.world.read(-1, ground, 1)).toBe(Block.TilledEarth)
  expect(restored.player.pose).toEqual(original.player.pose)
  expect(restored.tutorial).toBe(2)
})

test('another tab cannot overwrite a newer revision or an incompatible save', async () => {
  const db = new IDBFactory()
  const first = new SaveService(db)
  const second = new SaveService(db)
  const session = new Session('id', 'Test', 'Test', 'free')
  await first.put(makeRecord(session.snapshot(), 1), 0)
  await expect(second.put(makeRecord(session.snapshot(), 1), 0)).rejects.toThrow(/in einem anderen/)
  const invalid = { ...makeRecord(session.snapshot(), 2), format: 999 }
  await expect(first.put(invalid, 1)).rejects.toThrow(/Version/)
  await new Promise<void>((resolve, reject) => {
    const request = db.open('wuerfelwild', 1)
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const database = request.result
      const transaction = database.transaction('worlds', 'readwrite')
      transaction.objectStore('worlds').put(invalid, 'id')
      transaction.oncomplete = () => { database.close(); resolve() }
      transaction.onabort = () => { database.close(); reject(transaction.error) }
    }
  })
  await expect(second.load('id')).rejects.toThrow(/Version/)
  await expect(second.put(makeRecord(session.snapshot(), 3), 2)).rejects.toThrow(/Version/)
})

test('old worlds keep their edits after adopting the coast, and offshore health can be saved', async () => {
  const service = new SaveService(new IDBFactory())
  const seed = 'Küste'
  const original = new Session('coast', 'Hafen', seed, 'collect')
  const world = original.world
  const column = world.request(7, 0)
  world.acceptData(7, 0, column.revision, world.terrain.generate(7, 0))
  expect(world.set(127, 40, 3, Block.Boards)).toBe(true)
  const legacy = { ...makeRecord(original.snapshot(), 1), generator: 1, offshore: undefined }
  await service.put(legacy, 0)
  const loaded = await service.load(original.id)
  const migrated = new Session(loaded.id, loaded.name, seed, loaded.mode, loaded)
  const nextColumn = migrated.world.request(7, 0)
  migrated.world.acceptData(7, 0, nextColumn.revision, migrated.world.terrain.generate(7, 0))
  expect(migrated.world.read(127, 40, 3)).toBe(Block.Boards)
  migrated.player.pose.position = [600, 30.5, -700]
  migrated.stepOffshore(6)
  await service.put(makeRecord(migrated.snapshot(), 2), 1)
  const refreshed = await service.load(original.id)
  expect(refreshed.generator).toBe(2)
  expect(refreshed.pose.position).toEqual([600, 30.5, -700])
  expect(refreshed.offshore).toEqual({ health: 85, exposure: 4 })
  expect(refreshed.deltas).toEqual(legacy.deltas)
})
