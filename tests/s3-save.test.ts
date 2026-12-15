import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, test } from 'vitest'
import { Room } from '../server/room'
import { RoomStore } from '../server/room-store'
import type { SaveObjects } from '../server/save-files'
import type { RoomRecord } from '../src/multiplayer/protocol'
import { INVENTORY_SIZE } from '../src/game/inventory'
import { initialPrefabChests } from '../src/game/prefab-chests'
import { Block } from '../src/world/blocks'
import { ARCHITECTURE_VERSION, CROWN_GENERATOR_VERSION, EXPEDITION_GENERATOR_VERSION, FJORD_GENERATOR_VERSION, GENERATOR_VERSION, MOUNTAIN_ASCENT_VERSION,
  NECROPOLIS_GENERATOR_VERSION, REGIONAL_ISLANDS_VERSION, RIFT_GENERATOR_VERSION, SNOW_MINERALS_VERSION, STEPPE_GENERATOR_VERSION, URBAN_REGION_VERSION, cellIndex } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { packBlockDelta } from '../src/world/voxel-delta'
import { World } from '../src/world/world'

const directories: string[] = []
const account = 'a'.repeat(64)
const record: RoomRecord = {
  code: 'A234567', island: 'Lotsenholm', seed: 'suedsee:Kiesel', mode: 'collect', generator: GENERATOR_VERSION,
  time: 78, deltas: [cellIndex(-1, 32, -1) * 16 + Block.Air], fires: [],
  players: { [account]: {
    inventory: [{ id: Block.Boards, count: 3 }, ...Array(INVENTORY_SIZE - 1).fill(null)],
    offshore: { health: 100, exposure: 0 }, revision: 2,
  } },
  positions: { [account]: { position: [.5, 33, 42.5], yaw: .4, pitch: -.2 } },
}

function directory() {
  const path = mkdtempSync(join(tmpdir(), 'wuerfelwild-s3-'))
  directories.push(path)
  return path
}

class Bucket implements SaveObjects {
  private readonly contents = new Map<string, string>()

  async list() { return [...this.contents.keys()] }
  async read(key: string) { return this.contents.get(key)! }
  async write(key: string, body: string) { this.contents.set(key, body) }
}

afterEach(() => {
  for (const path of directories.splice(0)) rmSync(path, { recursive: true, force: true })
})

test('restores island edits, inventory, position and WatchYT profile from a bucket onto an empty disk', async () => {
  const path = directory()
  const local = new RoomStore(path)
  local.write(record)
  local.rememberProfile(account, { avatar: 'mira', code: record.code })

  const bucket = new Bucket()
  const online = new RoomStore(path, bucket)
  await online.open()
  await online.flush()

  const restored = new RoomStore(directory(), bucket)
  await restored.open()
  expect(restored.list()).toEqual([{ code: record.code, name: 'Lotsenholm', mode: 'collect', count: 0, biome: 'suedsee' }])
  expect(restored.read(record.code)?.deltas).toEqual(record.deltas)
  expect(restored.read(record.code)?.positions).toEqual(record.positions)
  expect(restored.character(account)).toEqual(record.players?.[account])
  expect(restored.profile(account)).toEqual({ avatar: 'mira', code: record.code })
})

test('retains newer local saves across an upload outage, restart and retry', async () => {
  class InterruptedBucket extends Bucket {
    offline = false

    override async write(key: string, body: string) {
      if (this.offline) throw new Error('S3 unreachable')
      return super.write(key, body)
    }
  }
  const bucket = new InterruptedBucket()
  const path = directory()
  const original = new RoomStore(path, bucket)
  await original.open()
  original.write(record)
  await original.flush()

  bucket.offline = true
  original.write({ ...record, time: 124 })
  await expect(original.flush()).rejects.toThrow('S3 unreachable')
  expect(new RoomStore(path).read(record.code)?.time).toBe(124)

  bucket.offline = false
  const restarted = new RoomStore(path, bucket)
  await restarted.open()
  expect(restarted.read(record.code)?.time).toBe(124)
  await restarted.flush()
  const restored = new RoomStore(directory(), bucket)
  await restored.open()
  expect(restored.read(record.code)?.time).toBe(124)
})

test('a save made while S3 is uploading an older revision remains queued', async () => {
  let release!: () => void
  const blocked = new Promise<void>(resolve => { release = resolve })
  class DelayedBucket extends Bucket {
    override async write(key: string, body: string) {
      await blocked
      return super.write(key, body)
    }
  }
  const bucket = new DelayedBucket()
  const store = new RoomStore(directory(), bucket)
  await store.open()
  store.write(record)
  const previous = store.flush()
  store.write({ ...record, time: 93 })
  release()
  await previous
  expect(store.read(record.code)?.time).toBe(93)

  await store.flush()
  const restored = new RoomStore(directory(), bucket)
  await restored.open()
  expect(restored.read(record.code)?.time).toBe(93)
})

test('refuses to overwrite distinct pre-existing local and S3 worlds with the same code', async () => {
  const bucket = new Bucket()
  const remote = new RoomStore(directory(), bucket)
  await remote.open()
  remote.write(record)
  await remote.flush()

  const path = directory()
  const local = new RoomStore(path)
  local.write({ ...record, time: 75 })
  await expect(new RoomStore(path, bucket).open()).rejects.toThrow('Beide Kopien bleiben erhalten')
  expect(new RoomStore(path).read(record.code)?.time).toBe(75)
  const restored = new RoomStore(directory(), bucket)
  await restored.open()
  expect(restored.read(record.code)?.time).toBe(78)
})

test.each([REGIONAL_ISLANDS_VERSION, SNOW_MINERALS_VERSION, MOUNTAIN_ASCENT_VERSION, ARCHITECTURE_VERSION,
  URBAN_REGION_VERSION, EXPEDITION_GENERATOR_VERSION, FJORD_GENERATOR_VERSION, RIFT_GENERATOR_VERSION, NECROPOLIS_GENERATOR_VERSION, STEPPE_GENERATOR_VERSION, CROWN_GENERATOR_VERSION])('startup resets generator %d once and preserves map links and WatchYT profiles', async generator => {
  const bucket = new Bucket()
  const key = record.code + '.json'
  const original = { ...record, generator, islandRevision: 4, width: 2048, depth: 1024, shape: 'atoll',
    location: { cell: [1, -2], position: [309, -412], parent: 'B234567' }, format: 1 }
  await bucket.write(key, JSON.stringify(original))
  await bucket.write('profiles/' + account + '.json', JSON.stringify({ avatar: 'mira', code: record.code }))
  const store = new RoomStore(directory(), bucket)
  await store.open()
  const current = store.read(record.code)!
  expect(current).toMatchObject({
    generator: GENERATOR_VERSION, islandRevision: 5, width: 2048, depth: 1024, shape: 'atoll',
    location: original.location, seed: original.seed, island: original.island, deltas: [], fires: [],
    chests: initialPrefabChests(new Terrain(original.seed, undefined, 2048, 'atoll', undefined, 1024)),
  })
  expect(current.positions).toBeUndefined()
  expect(store.character(account)).toBeUndefined()
  expect(store.profile(account)).toEqual({ avatar: 'mira', code: record.code })
  const room = new Room(current)
  const fresh = room.join('test', { name: 'Mira', avatar: 'mira' }, () => {}, account,
    { resume: record.positions![account], islandRevision: 4, rememberPosition: true })
  expect(fresh.player?.inventory.every(slot => slot === null)).toBe(true)
  expect(room.departure('test').avatar).toBe('mira')
  const restarted = new RoomStore(directory(), bucket)
  await restarted.open()
  expect(restarted.read(record.code)).toEqual(current)
})

test.each(['disk', 'S3'] as const)('recovers a damaged %s island once and retains healthy islands and character slots', async backend => {
  const bucket = backend === 'S3' ? new Bucket() : undefined
  const path = directory()
  const put = async (key: string, value: unknown) => {
    const body = JSON.stringify(value)
    if (bucket) await bucket.write(key, body)
    else writeFileSync(join(path, key), body)
  }
  const otherCode = 'B234567'
  const link = { cell: [1, -2], parent: otherCode }
  const fresh = new World(record.code, record.seed, [], GENERATOR_VERSION, true, undefined, 512, 'oval')
  const chests = fresh.chests.snapshot()
  expect(chests.length).toBeGreaterThan(0)
  const progress = record.players![account]
  const inventory = progress.inventory.slice()
  inventory[1] = { id: 65535, count: 1 }
  await put(record.code + '.json', { ...record, format: 1, islandRevision: 7, width: 512, shape: 'oval', location: link, chests: [],
    players: { [account]: { ...progress, inventory } }, deltas: [...record.deltas, packBlockDelta(cellIndex(1, 32, 1), 65535)] })
  await put(otherCode + '.json', { ...record, code: otherCode, format: 1, island: 'Nebeninsel' })
  const store = new RoomStore(path, bucket)
  await store.open()
  const restored = store.read(record.code)!
  expect(store.wasRecovered(record.code)).toBe(true)
  expect(store.wasRecovered(otherCode)).toBe(false)
  expect(restored).toMatchObject({ seed: record.seed, island: 'Lotsenholm', location: link, width: 512, shape: 'oval',
    islandRevision: 8, deltas: [], fires: [], chests, players: record.players })
  expect(restored.positions).toBeUndefined()
  const room = new Room(restored, store.wasRecovered(record.code))
  const welcome = room.join('test', { name: 'Mira', avatar: 'mira' }, () => {}, account,
    { resume: record.positions![account], islandRevision: 7, rememberPosition: true })
  expect(welcome.recovered).toBe(true)
  expect(welcome.pose).not.toEqual(record.positions![account])
  expect(room.departure('test').avatar).toBe('mira')
  expect(store.read(otherCode)?.deltas).toEqual(record.deltas)

  const restarted = new RoomStore(bucket ? directory() : path, bucket)
  await restarted.open()
  expect(restarted.read(record.code)).toMatchObject({ islandRevision: 8, chests })
  expect(restarted.wasRecovered(record.code)).toBe(false)
})
