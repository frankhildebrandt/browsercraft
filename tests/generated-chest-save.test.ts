import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { IDBFactory } from 'fake-indexeddb'
import { afterEach, expect, test, vi } from 'vitest'
import { Room } from '../server/room'
import { RoomStore } from '../server/room-store'
import { chestInventory } from '../src/game/chest-storage'
import type { ChestRecord } from '../src/game/chest-storage'
import { STACK_LIMIT } from '../src/game/inventory'
import { Session } from '../src/game/session'
import type { RoomRecord, ServerMessage } from '../src/multiplayer/protocol'
import { makeRecord } from '../src/save/save-record'
import type { SaveRecord } from '../src/save/save-record'
import { SaveService } from '../src/save/save-service'
import { Block, Item } from '../src/world/block-ids'
import { AREA, GENERATOR_VERSION, cellIndex, chunkOf, columnIndex, localOf } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { packBlockDelta, packFlowDelta } from '../src/world/voxel-delta'
import { birch, woodVariant } from '../src/world/wood-species'

const generated: Vec3 = [2, 41, -515]
const placed: Vec3 = [5, 41, -515]
const generatedIndex = cellIndex(...generated)
const generatedChest = woodVariant(Block.Chest, birch)
const chestColumn = [chunkOf(generated[0]), chunkOf(generated[2])] as const
const directories: string[] = []
const code = 'A234567'

function smallTerrain() {
  vi.spyOn(Terrain.prototype, 'surface').mockReturnValue(40)
  return vi.spyOn(Terrain.prototype, 'generateColumn').mockImplementation(function (this: Terrain, cx, cz) {
    const data = new Uint16Array(AREA * 48)
    data.fill(Block.Stone, AREA * 40, AREA * 41)
    if (cx === chestColumn[0] && cz === chestColumn[1] && this.width === 1024 && this.depth === 2048 &&
        this.shape === 'oval' && this.biome === 'temperate') {
      const [x, y, z] = generated
      data[columnIndex(localOf(x), y, localOf(z))] = generatedChest
    }
    return { data, oceanFloor: null, sections: new Map() }
  })
}

function loadChestColumn({ world }: Session) {
  const column = world.request(...chestColumn)
  expect(world.acceptData(...chestColumn, column.revision, world.terrain.generate(...chestColumn))).toBe(true)
}

function filledIsland() {
  const session = new Session('chests', 'Kisteninsel', 'Kiesel', 'collect')
  const layout = { width: 1024, depth: 2048, shape: 'oval', biome: 'temperate' } as const
  const island = new Session(session.id, session.name, session.seed, session.mode, { ...session.snapshot(), ...layout })
  loadChestColumn(island)
  expect(island.world.set(...placed, Block.Chest)).toBe(true)
  for (const [cell, id, count] of [[generated, Block.Stone, 12], [placed, Block.Boards, 3]] as const) {
    const contents = chestInventory()
    contents.add(id, count)
    expect(island.world.chests.write(cell, contents)).toBe(true)
  }
  return island
}

function storeDirectory() {
  const path = mkdtempSync(join(tmpdir(), 'wuerfelwild-chests-'))
  directories.push(path)
  return path
}

function roomRecord(island: Session): RoomRecord {
  const { name, seed, mode, width, depth, shape, biome, time, deltas, fires, chests } = island.snapshot()
  return { code, island: name, seed, mode, width, depth, shape, biome, time, deltas: Array.from(deltas),
    fires: fires ?? [], chests, generator: island.world.terrain.version, islandRevision: 1 }
}

function overwriteLocalSave(factory: IDBFactory, record: SaveRecord) {
  return new Promise<void>((resolve, reject) => {
    const request = factory.open('wuerfelwild')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const transaction = db.transaction('worlds', 'readwrite')
      transaction.objectStore('worlds').put(record, record.id)
      transaction.oncomplete = () => { db.close(); resolve() }
      transaction.onabort = () => { db.close(); reject(transaction.error) }
    }
  })
}

afterEach(() => {
  vi.restoreAllMocks()
  for (const path of directories.splice(0)) rmSync(path, { recursive: true, force: true })
})

test('new prefab chests start with reproducible finds and stay empty after saving', async () => {
  const seed = 'nebelkrone:Glockenmoor 1~reich'
  const sample = new Session(code, 'Kisteninsel', seed, 'collect')
  const fresh = { ...sample.snapshot(), generator: GENERATOR_VERSION, width: 512, depth: 512, shape: 'oval', chests: undefined } as const
  const island = new Session(code, fresh.name, seed, 'collect', fresh)
  const abbey = island.world.terrain.prefabs.find(site => site.design.id === 'nebelkrone-abbey')!
  const cells = [...abbey.overview()].filter(([, block]) => block === Block.Chest).map(([cell]) => cell)
  const [reliquary] = cells.filter(cell => island.world.chests.read(cell).count(Item.SilverIngot))
  expect(reliquary).toBeDefined()
  const original = island.world.chests.snapshot()
  expect(original.length).toBeGreaterThanOrEqual(2)
  expect(new Session(code, fresh.name, seed, 'collect', fresh).world.chests.snapshot()).toEqual(original)
  expect(new Room(roomRecord(island)).snapshot().chests).toEqual(original)

  const column = [chunkOf(reliquary[0]), chunkOf(reliquary[2])] as const
  const loaded = island.world.request(...column)
  island.world.acceptData(...column, loaded.revision, island.world.terrain.generate(...column))
  expect(island.world.chests.write(reliquary, chestInventory())).toBe(true)
  const service = new SaveService(new IDBFactory())
  await service.put(makeRecord(island.snapshot(), 1), 0)
  const stored = await service.load(code)
  const restored = new Session(code, fresh.name, seed, 'collect', stored)
  expect(restored.world.chests.read(reliquary).slots.every(slot => slot === null)).toBe(true)
  expect(restored.world.chests.snapshot()).toHaveLength(original.length - 1)
})

test('local saves reload generated and placed chests with their contents', async () => {
  const generate = smallTerrain()
  const island = filledIsland()
  const factory = new IDBFactory()
  const service = new SaveService(factory)
  expect(island.snapshot().deltas).toHaveLength(1)
  generate.mockClear()

  for (let revision = 1; revision <= 3; revision++) {
    await service.put(makeRecord(island.snapshot(), revision), revision - 1)
    if (revision < 3) expect(island.world.set(7, 41, -515, revision === 1 ? Block.Stone : Block.Boards)).toBe(true)
  }
  expect(generate).toHaveBeenCalledTimes(1)
  const stored = await new SaveService(factory).load(island.id)
  expect(stored.recovered).toBeUndefined()
  expect(stored.revision).toBe(3)
  expect(generate.mock.calls.every(([cx, cz]) => cx === chestColumn[0] && cz === chestColumn[1])).toBe(true)

  const restored = new Session(stored.id, stored.name, stored.seed, stored.mode, stored)
  loadChestColumn(restored)
  expect(restored.world.read(...generated)).toBe(generatedChest)
  expect(restored.world.chests.read(generated).count(Block.Stone)).toBe(12)
  expect(restored.world.read(...placed)).toBe(Block.Chest)
  expect(restored.world.chests.read(placed).count(Block.Boards)).toBe(3)
})

test('flow deltas do not hide a generated chest', async () => {
  smallTerrain()
  const service = new SaveService(new IDBFactory())
  const island = filledIsland()
  const saved = makeRecord(island.snapshot(), 1)
  const deltas = Float64Array.of(...saved.deltas, packFlowDelta(generatedIndex, Block.Air))
  await service.put({ ...saved, deltas }, 0)

  const stored = await service.load(saved.id)
  const restored = new Session(stored.id, stored.name, stored.seed, stored.mode, stored)
  loadChestColumn(restored)
  expect(stored.recovered).toBeUndefined()
  expect(restored.world.read(...generated)).toBe(generatedChest)
  expect(restored.world.chests.read(generated).count(Block.Stone)).toBe(12)
})

test.each([
  { damage: 'removed generated chest', index: generatedIndex, count: 12, edits: [packBlockDelta(generatedIndex, Block.Air)] },
  { damage: 'replaced generated chest', index: generatedIndex, count: 12,
    edits: [packBlockDelta(generatedIndex, Block.Chest), packBlockDelta(generatedIndex, Block.Stone)] },
  { damage: 'inventory on a non-chest cell', index: cellIndex(7, 40, -515), count: 12, edits: [] },
  { damage: 'invalid chest stack', index: generatedIndex, count: STACK_LIMIT + 1, edits: [] },
  { damage: 'out-of-bounds position', index: cellIndex(512, 41, -515), count: 12, edits: [] },
])('a local save recovers and the server drops only the stray chest of a save with $damage', async ({ index, count, edits }) => {
  smallTerrain()
  const island = filledIsland()
  const inventory = chestInventory()
  inventory.slots[0] = { id: Block.Stone, count }
  const chests: ChestRecord[] = [[index, inventory.slots]]

  const factory = new IDBFactory()
  const local = new SaveService(factory)
  const saved = makeRecord(island.snapshot(), 1)
  await local.put(saved, 0)
  const deltas = [...saved.deltas, ...edits]
  await overwriteLocalSave(factory, { ...saved, deltas: Float64Array.from(deltas), chests })
  const recovered = await local.load(saved.id)
  expect(recovered).toMatchObject({ recovered: true, revision: 2, chests: [] })
  expect(recovered.deltas).toHaveLength(0)

  const path = storeDirectory()
  new RoomStore(path).write({ ...roomRecord(island), deltas, chests })
  const server = new RoomStore(path)
  await server.open()
  expect(server.wasRecovered(code)).toBe(false)
  expect(server.read(code)).toMatchObject({ islandRevision: 1, chests: [], deltas })
})

test('a stray chest leaves the other chests, block edits and players of a server island in place', async () => {
  smallTerrain()
  const record = roomRecord(filledIsland())
  const stray = chestInventory()
  stray.add(Block.Stone, 4)
  const players = { ['a'.repeat(64)]: { inventory: Array(24).fill(null), offshore: { health: 100, exposure: 0 } } }
  const path = storeDirectory()
  const saved = { ...record, players, chests: [...record.chests!, [cellIndex(7, 40, -515), stray.slots] as ChestRecord] }
  new RoomStore(path).write(saved)
  const server = new RoomStore(path)
  await server.open()
  expect(server.wasRecovered(code)).toBe(false)
  expect(server.read(code)).toMatchObject({ islandRevision: 1, deltas: record.deltas, chests: record.chests, players })
})

test('the desktop lobby lists saved islands without generating any terrain and checks chests on entry', async () => {
  const generate = smallTerrain()
  const path = storeDirectory()
  const record = roomRecord(filledIsland())
  const stray = [cellIndex(7, 40, -515), record.chests![0][1]] as ChestRecord
  const saves = new RoomStore(path)
  saves.write({ ...record, location: { cell: [0, 0] }, chests: [...record.chests!, stray] })
  saves.write({ ...record, location: { cell: [1, 0] }, code: 'B234567', seed: 'Nebeninsel' })
  generate.mockClear()

  const store = new RoomStore(path)
  await store.open({ deferTerrain: true })
  expect(store.list().map(site => site.code).sort()).toEqual([code, 'B234567'])
  expect(generate).not.toHaveBeenCalled()
  expect(store.read(code)).toMatchObject({ chests: record.chests, deltas: record.deltas })
  expect(generate).toHaveBeenCalledTimes(1)
  expect(store.wasRecovered(code)).toBe(false)
})

test('repair checks each affected column once even when the first two chests moved', () => {
  const generate = smallTerrain()
  const record = roomRecord(filledIsland())
  const store = new RoomStore(storeDirectory())
  const moved = [7, 9].map(x => [cellIndex(x, 40, -515), record.chests![0][1]] as ChestRecord)
  store.write({ ...record, chests: [...moved, ...record.chests!] })
  generate.mockClear()
  expect(store.read(code)?.chests).toEqual(record.chests)
  expect(generate).toHaveBeenCalledTimes(1)
})

test('a restarted server room opens both saved chests with their contents', async () => {
  const generate = smallTerrain()
  const path = storeDirectory()
  new RoomStore(path).write(roomRecord(filledIsland()))

  const store = new RoomStore(path)
  await store.open()
  generate.mockClear()
  const stored = store.read(code)!
  expect(generate).not.toHaveBeenCalled()
  expect(store.wasRecovered(code)).toBe(false)
  expect(stored.deltas).toHaveLength(1)
  const room = new Room(stored)

  for (const [target, stack] of [[generated, { id: Block.Stone, count: 12 }], [placed, { id: Block.Boards, count: 3 }]] as const) {
    const id = String(target[0])
    const pose = { position: [target[0] + .5, target[1], target[2] + 2.5] as Vec3, yaw: 0, pitch: -.5 }
    const messages: ServerMessage[] = []
    room.join(id, { name: 'Mira', avatar: 'mira' }, message => messages.push(message), id.repeat(64),
      { resume: pose, islandRevision: stored.islandRevision })
    room.command(id, { type: 'resume' })
    room.input(id, { type: 'input', pose, target, item: Block.Air, slot: 0, motion: 'Idle',
      mine: false, place: true, force: false, interact: true })
    room.tick(.05)
    expect(messages).toContainEqual(expect.objectContaining({ type: 'chest', open: true,
      chest: { cell: target, slots: expect.arrayContaining([stack]) } }))
  }
})

test('server validation checks a changed save even after accepting its previous contents', async () => {
  smallTerrain()
  const store = new RoomStore(storeDirectory())
  const record = roomRecord(filledIsland())
  store.write(record)
  await store.open()
  const deltas = [...record.deltas, packBlockDelta(generatedIndex, Block.Air)]
  store.write({ ...record, deltas })
  const placedChest = record.chests!.filter(([index]) => index !== generatedIndex)
  expect(store.read(code)).toMatchObject({ islandRevision: 1, chests: placedChest, deltas })
  expect(store.wasRecovered(code)).toBe(false)
})

test('the server can reload a checkpoint of its own live room without generating chest columns', () => {
  const generate = smallTerrain()
  const store = new RoomStore(storeDirectory())
  const room = new Room(roomRecord(filledIsland()))
  const checkpoint = room.snapshot()
  store.writeCheckpoint(checkpoint)
  generate.mockClear()
  expect(store.read(code)?.chests).toEqual(checkpoint.chests)
  expect(generate).not.toHaveBeenCalled()
})
