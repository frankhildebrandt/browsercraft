import { IDBFactory } from 'fake-indexeddb'
import { expect, test } from 'vitest'
import { SaveService } from '../src/save/save-service'
import type { ExpeditionRecord } from '../src/save/expedition-record'
import { makeRecord } from '../src/save/save-record'
import { DEFAULT_BAR, Session } from '../src/game/session'
import { Block, Item } from '../src/world/blocks'
import { ARCHITECTURE_VERSION, CROWN_GENERATOR_VERSION, EXPEDITION_GENERATOR_VERSION, FJORD_GENERATOR_VERSION, GENERATOR_VERSION, MOUNTAIN_ASCENT_VERSION, MOUNTAIN_GENERATOR_VERSION,
  NECROPOLIS_GENERATOR_VERSION, RIFT_GENERATOR_VERSION, SNOW_MINERALS_VERSION, STEPPE_GENERATOR_VERSION, URBAN_REGION_VERSION, cellIndex } from '../src/world/grid'
import { dockArrival } from '../src/world/island-admin'
import { packBlockDelta } from '../src/world/voxel-delta'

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
    const request = db.open('wuerfelwild')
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

test('loading a damaged island rebuilds it once and preserves the other islands and valid inventory', async () => {
  const db = new IDBFactory()
  const service = new SaveService(db)
  const session = new Session('rescue', 'Heimathafen', 'Kiesel', 'collect')
  session.inventory.add(Block.Boards, 7)
  const expedition: ExpeditionRecord = { title: session.name, current: session.id, islands: [
    { code: session.id, name: session.name, mode: 'collect', count: 0, biome: 'temperate', location: { cell: [0, 0] } },
    { code: 'neighbor', name: 'Nebeninsel', mode: 'collect', count: 0, biome: 'alpen', location: { cell: [1, 0] } },
    { code: 'damaged', name: 'Anderer Hafen', mode: 'collect', count: 0, biome: 'temperate', location: { cell: [0, 1] } },
  ] }
  const saved = makeRecord(session.snapshot(), 4, expedition)
  await service.put(saved, 0)
  const validDelta = packBlockDelta(cellIndex(12, 55, 13), Block.Boards)
  const badDelta = packBlockDelta(cellIndex(13, 55, 13), 65535)
  const inventory = saved.inventory.slice()
  inventory[7] = { id: 65535, count: 1 }
  await new Promise<void>((resolve, reject) => {
    const request = db.open('wuerfelwild')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const database = request.result
      const write = database.transaction(['worlds', 'visited-islands'], 'readwrite')
      write.objectStore('worlds').put({ ...saved, inventory, deltas: Float64Array.of(validDelta, badDelta) }, saved.id)
      write.objectStore('visited-islands').put({ ...saved, name: 'Nebeninsel', expedition: undefined,
        deltas: Float64Array.of(validDelta) }, [saved.id, 'neighbor'])
      write.objectStore('visited-islands').put({ ...saved, name: 'Anderer Hafen', expedition: undefined,
        pose: null, deltas: Float64Array.of(validDelta) }, [saved.id, 'damaged'])
      write.oncomplete = () => { database.close(); resolve() }
      write.onabort = () => { database.close(); reject(write.error) }
    }
  })

  const [first, second] = await Promise.all([service.load(saved.id), new SaveService(db).load(saved.id)])
  expect([first, second].filter(island => island.recovered)).toHaveLength(1)
  for (const record of [first, second]) {
    expect(record).toMatchObject({ seed: saved.seed, name: saved.name, revision: 5, expedition, inventory: saved.inventory })
    expect(record.deltas).toHaveLength(0)
    const restored = new Session(record.id, record.name, record.seed, record.mode, record)
    expect(record.pose).toEqual(dockArrival(restored.world.dock.position))
  }
  expect(await service.loadIsland(saved.id, 'damaged')).toMatchObject({ recovered: true, name: 'Anderer Hafen', revision: 5 })
  expect(await service.loadIsland(saved.id, 'neighbor')).toMatchObject({ deltas: Float64Array.of(validDelta), revision: 4 })
})

test.each([
  [2, 1], [3, MOUNTAIN_GENERATOR_VERSION - 1], [4, MOUNTAIN_GENERATOR_VERSION - 1],
  [5, MOUNTAIN_GENERATOR_VERSION - 1], [7, SNOW_MINERALS_VERSION], [7, MOUNTAIN_ASCENT_VERSION], [7, ARCHITECTURE_VERSION],
  [7, URBAN_REGION_VERSION], [7, EXPEDITION_GENERATOR_VERSION], [7, FJORD_GENERATOR_VERSION], [7, RIFT_GENERATOR_VERSION], [7, NECROPOLIS_GENERATOR_VERSION], [7, STEPPE_GENERATOR_VERSION], [7, CROWN_GENERATOR_VERSION],
])('database version %d rebuilds generator %d with empty inventories and safe docks', async (version, generator) => {
  const db = new IDBFactory()
  const original = new Session('coast', 'Hafen', 'Kiesel', 'collect')
  original.inventory.add(Block.Boards, 7)
  original.player.pose.position = [600, 30.5, -700]
  const legacy = {
    ...makeRecord(original.snapshot(), 1), generator,
    width: undefined, depth: undefined, shape: undefined, biome: undefined,
    deltas: Uint32Array.of(packBlockDelta(cellIndex(127, 40, 3), Block.Boards)),
  }
  const expedition = {
    title: original.name, current: original.id,
    islands: [
      { code: original.id, name: original.name, mode: 'collect', count: 0, location: { cell: [0, 0] }, biome: 'temperate' },
      { code: 'neighbor', name: 'Nebeninsel', mode: 'collect', count: 0, location: { cell: [1, 0] }, biome: 'alpen' },
    ],
  }
  await new Promise<void>((resolve, reject) => {
    const request = db.open('wuerfelwild', version)
    request.onupgradeneeded = () => {
      const main = request.result.createObjectStore('worlds')
      const visited = request.result.createObjectStore('visited-islands')
      main.put({ ...legacy, expedition }, original.id)
      visited.put({ ...legacy, generator: version === 2 ? MOUNTAIN_GENERATOR_VERSION - 1 : generator,
        name: 'Nebeninsel', biome: 'alpen', width: 512, shape: 'oval' },
        [original.id, 'neighbor'])
    }
    request.onsuccess = () => { request.result.close(); resolve() }
    request.onerror = () => reject(request.error)
  })
  const service = new SaveService(db)
  const migrated = await service.load(original.id)
  const neighbor = await service.loadIsland(original.id, 'neighbor')
  expect(migrated.expedition).toEqual(expedition)
  expect(neighbor).toMatchObject({ width: 512, shape: 'oval', biome: 'alpen' })
  for (const stored of [migrated, neighbor]) {
    expect(stored).toMatchObject({ generator: GENERATOR_VERSION, revision: 2, bar: DEFAULT_BAR, selected: 0 })
    expect(stored.deltas).toHaveLength(0)
    expect(stored.inventory.every(slot => slot === null)).toBe(true)
    const restored = new Session(stored.id, stored.name, stored.seed, stored.mode, stored)
    expect(restored.player.pose).toEqual(dockArrival(restored.world.dock.position))
  }
  expect((await new SaveService(db).load(original.id)).revision).toBe(2)
})
