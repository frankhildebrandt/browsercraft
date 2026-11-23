import { IDBFactory } from 'fake-indexeddb'
import { expect, test } from 'vitest'
import { LocalIslands, localArrival } from '../src/game/local-islands'
import { Session } from '../src/game/session'
import { makeRecord } from '../src/save/save-record'
import { SaveService } from '../src/save/save-service'
import { SessionSave } from '../src/save/session-save'
import { Block } from '../src/world/blocks'
import { chunkOf } from '../src/world/grid'
import { validIslandAdmin } from '../src/world/island-admin'
import { randomIslandSettings } from '../src/world/random-island'
import { chartDistance, islandPosition } from '../src/world/sea-chart'

function discover(map: LocalIslands, code: string) {
  return map.destination({ explore: 93 }, () => code, () => .5)
}

test('the local chart uses the same course, range and discovery rules as multiplayer', () => {
  const start = LocalIslands.start(new Session('root', 'Startbucht', 'mediterran:Start', 'free'))
  expect(start.chart().routes).toEqual([])
  expect(() => start.destination({ explore: 90 }, () => 'never', () => .65)).toThrow(/keine neue Insel/)
  expect(start.record.islands).toHaveLength(1)

  const first = discover(start, 'wueste:Ziel')
  const next = start.arrive(first.island, true)
  const second = discover(next, 'vulkan:Ziel')
  const remote = next.arrive(second.island, true)
  expect(first.island).toMatchObject({ mode: 'collect', biome: 'wueste', location: { parent: 'root' } })
  expect(chartDistance(islandPosition(start.chart().origin.location), islandPosition(first.island.location))).toBeCloseTo(470, 0)
  expect(remote.chart().network.islands).toHaveLength(3)
  expect(remote.chart().network.links).toHaveLength(2)
  expect(remote.chart().routes.map(island => island.code)).toEqual([first.island.code])
  expect(() => remote.destination(start.chart().origin, () => 'unused')).toThrow(/keine bekannte Route/)
  expect(new Set(remote.record.islands.map(island => island.name)).size).toBe(3)
})

test('a random island proposal replaces the environment and layout in one save', async () => {
  const service = new SaveService(new IDBFactory())
  const source = new Session('random', 'Testinsel', 'alpen:Vorher', 'collect')
  source.time = 111
  source.weather.setOverride('blizzard')
  source.weather.skyOverride = 'violetAurora'
  source.weather.effectOverride = 'iceDust'
  source.inventory.add(Block.Stone, 3)
  const map = LocalIslands.start(source)
  await service.put(makeRecord(source.snapshot(), 1, map.record), 0)
  const settings = randomIslandSettings('4e7e0021667ef507')
  const { environment, ...layout } = settings
  expect(environment).toMatchObject({ weatherOverride: null, skyOverride: null, effectOverride: null })
  expect(validIslandAdmin({ type: 'island-reset', ...settings })).toBe(true)
  expect(randomIslandSettings(layout.seed)).toEqual(settings)
  expect(randomIslandSettings('7d73444deeacc850').environment).not.toEqual(environment)
  const { next, local } = map.regenerate(source, settings)
  expect(await new SessionSave(source, service, 1, () => {}, map.record).replace(next, local.record)).toBe(2)
  const record = await service.load(source.id)
  expect(record).toMatchObject({ ...layout, ...environment, name: source.name,
    pose: { position: next.world.dock.position }, inventory: source.inventory.snapshot(),
    expedition: { current: source.id, islands: [{ code: source.id, name: source.name, biome: layout.biome }] },
  })
})

test('a version-one IndexedDB world becomes an expedition and resumes its current island after reload', async () => {
  const indexedDB = new IDBFactory()
  const start = new Session('voyage', 'Alte Bucht', 'Start', 'free')
  start.assign(2, Block.LarchParquet)
  start.inventory.add(Block.Stone, 4)
  const x = -2, z = 0, y = start.world.terrain.surface(x, z)
  const cx = chunkOf(x), cz = chunkOf(z)
  const column = start.world.request(cx, cz)
  start.world.acceptData(cx, cz, column.revision, start.world.terrain.generate(cx, cz))
  expect(start.world.set(x, y, z, Block.Air)).toBe(true)
  const old = makeRecord(start.snapshot(), 1)
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('wuerfelwild', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('worlds').put(old, old.id)
    request.onerror = () => reject(request.error)
    request.onsuccess = () => { request.result.close(); resolve() }
  })

  const service = new SaveService(indexedDB)
  const restored = await service.load(old.id)
  expect(restored.expedition).toBeUndefined()
  const source = new Session(restored.id, restored.name, restored.seed, restored.mode, restored)
  const map = LocalIslands.start(source)
  const { island, seed } = discover(map, 'vulkan:Probe')
  const arrival = localArrival(source, island, undefined, seed)
  const next = map.arrive(island, true)
  const save = new SessionSave(source, service, restored.revision, () => {}, map.record)
  const transfer = save.transfer(arrival, next.record)
  const blurSave = save.flush()
  expect(await transfer).toBe(2)
  expect(await blurSave).toBe(true)

  const reopened = new SaveService(indexedDB)
  const active = await reopened.load(old.id)
  expect(active.expedition).toEqual(next.record)
  expect(active.pose.position).toEqual(arrival.world.dock.position)
  expect(active.inventory[0]).toEqual({ id: Block.Stone, count: 4 })
  expect(await reopened.list()).toMatchObject([{ id: old.id, name: old.name }])
  await expect(reopened.loadIsland(old.id, island.code)).rejects.toThrow(/nicht gefunden/)

  const resumed = new Session(active.id, active.name, active.seed, active.mode, active)
  resumed.inventory.consume(0, Block.Stone)
  resumed.time = 120
  const returnedMap = new LocalIslands(active.expedition!).arrive(map.chart().origin, false)
  const earlier = await reopened.loadIsland(old.id, old.id)
  expect(earlier.deltas).toEqual(old.deltas)
  const returned = localArrival(resumed, map.chart().origin, earlier)
  expect(returned.selectedId).toBe(Block.LarchParquet)
  expect(returned.inventory.count(Block.Stone)).toBe(3)
  expect(returned.time).toBe(old.time)
  expect(await new SessionSave(resumed, reopened, active.revision, () => {}, next.record)
    .transfer(returned, returnedMap.record)).toBe(3)
  const again = await reopened.load(old.id)
  expect(again.deltas).toEqual(old.deltas)
  expect(again.expedition?.current).toBe(old.id)
  expect((await reopened.loadIsland(old.id, island.code)).time).toBe(120)
})

test('a concurrent tab cannot advance the same voyage or create an orphaned archive', async () => {
  const indexedDB = new IDBFactory()
  const service = new SaveService(indexedDB)
  const source = new Session('race', 'Testinsel', 'Test', 'collect')
  const map = LocalIslands.start(source)
  await service.put(makeRecord(source.snapshot(), 1, map.record), 0)
  const first = discover(map, 'first')
  const second = discover(map, 'second')
  const voyage = ({ island, seed }: typeof first) => new SessionSave(source, new SaveService(indexedDB), 1, () => {}, map.record)
    .transfer(localArrival(source, island, undefined, seed), map.arrive(island, true).record)
  const outcomes = await Promise.all([voyage(first), voyage(second)])
  expect(outcomes.filter(value => value === 2)).toHaveLength(1)
  expect(outcomes.filter(value => value === undefined)).toHaveLength(1)
  const result = await service.load(source.id)
  expect(result.expedition?.islands).toHaveLength(2)
  expect((await service.loadIsland(source.id, source.id)).name).toBe(source.name)
  for (const { island } of [first, second]) {
    await expect(service.loadIsland(source.id, island.code)).rejects.toThrow(/nicht gefunden/)
  }
})
