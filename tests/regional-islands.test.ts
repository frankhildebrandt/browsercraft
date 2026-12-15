import { expect, test } from 'vitest'
import { IDBFactory } from 'fake-indexeddb'
import { decodeRoom } from '../server/room-record'
import { IslandSimulation } from '../src/game/island-simulation'
import { Session } from '../src/game/session'
import type { RoomRecord } from '../src/multiplayer/protocol'
import { LodCoverage } from '../src/render/lod-coverage'
import { makeRecord } from '../src/save/save-record'
import { SaveService } from '../src/save/save-service'
import { Block } from '../src/world/block-ids'
import { GENERATOR_VERSION, HEIGHT, MIN_Y, MOUNTAIN_GENERATOR_VERSION, REGIONAL_ISLANDS_VERSION, SIZE, cellCoordinates, cellIndex, chunkOf } from '../src/world/grid'
import { islandMapData, islandMapWithBuildings } from '../src/world/island-map-data'
import { islandSizes, regionalSizes, validIslandSize } from '../src/world/island-size'
import { peakSite } from '../src/world/alpine-relief'
import { IslandShape } from '../src/world/island-shape'
import { mountainSpine } from '../src/world/mountain-spine'
import { seedHash } from '../src/world/noise'
import { Terrain } from '../src/world/terrain'
import { terrainOverview } from '../src/world/terrain-overview'
import { deltaArray, deltaFitsIsland, packBlockDelta, packFlowDelta, unpackDelta } from '../src/world/voxel-delta'
import { flowingWater } from '../src/world/water-level'
import { World } from '../src/world/world'
import type { Vec3 } from '../src/world/grid'

test('offers 20 distinct regional formats in addition to the original squares', () => {
  expect(regionalSizes).toHaveLength(20)
  expect(new Set(islandSizes.map(size => size.join('×'))).size).toBe(26)
  expect(regionalSizes.filter(([width, depth]) => width !== depth).length).toBeGreaterThanOrEqual(10)
  expect(validIslandSize(10000, 10000)).toBe(true)
  expect(validIslandSize(10000, 1024)).toBe(false)
  expect(validIslandSize(1024, 2048, MOUNTAIN_GENERATOR_VERSION)).toBe(false)
})

test('older regional saves regenerate and keep their name, seed and rectangular configuration', async () => {
  const world = new World('existing', 'alpen:Hochgrat', [], GENERATOR_VERSION, true, undefined, 2048, 'oval', 'alpen', 1024)
  const session = new Session(world.id, 'Bestandsinsel', world.seed, 'collect', undefined, new IslandSimulation(world))
  const original = makeRecord({ ...session.snapshot(), generator: REGIONAL_ISLANDS_VERSION, chests: [],
    deltas: deltaArray([packBlockDelta(cellIndex(400, 151, 25), Block.Boards)]) }, 1)
  original.inventory[0] = { id: Block.Boards, count: 3 }
  const factory = new IDBFactory()
  await new Promise<void>((resolve, reject) => {
    const request = factory.open('wuerfelwild', 6)
    request.onupgradeneeded = () => {
      request.result.createObjectStore('worlds').put(original, original.id)
      request.result.createObjectStore('visited-islands').put(original, [original.id, 'neighbor'])
    }
    request.onsuccess = () => { request.result.close(); resolve() }
    request.onerror = () => reject(request.error)
  })
  const service = new SaveService(factory)
  const saved = await service.load(original.id)
  for (const island of [saved, await service.loadIsland(original.id, 'neighbor')]) {
    expect(island).toMatchObject({ generator: GENERATOR_VERSION, width: 2048, depth: 1024, name: original.name, seed: original.seed })
    expect(island.deltas).toHaveLength(0)
    expect(island.inventory.every(slot => slot === null)).toBe(true)
  }
  expect(await service.load(original.id)).toEqual(saved)
})

test('regional world bounds, sparse deltas and persisted room dimensions preserve both axes', () => {
  const world = new World('A234567', 'Weite Küste', [], GENERATOR_VERSION, true, undefined, 10000, 'oval', 'temperate', 6144)
  const { minX, maxX, minZ, maxZ } = world.terrain
  expect([maxX - minX + 1, maxZ - minZ + 1]).toEqual([10000, 6144])
  expect([minX, minZ, maxX + 1, maxZ + 1].every(n => n % SIZE === 0)).toBe(true)
  expect(world.contains(minX, minZ)).toBe(true)
  expect(world.contains(minX, minZ - 1)).toBe(false)
  expect(world.contains(maxX + 1, 0)).toBe(false)
  expect(world.contains(0, maxZ + 1)).toBe(false)

  const corner: Vec3 = [maxX, HEIGHT - 1, maxZ]
  const low: Vec3 = [minX, MIN_Y + 1, minZ]
  expect(cellCoordinates(cellIndex(...corner))).toEqual(corner)
  expect(cellCoordinates(cellIndex(...low))).toEqual(low)
  const placed = packBlockDelta(cellIndex(...corner), Block.Boards)
  const removed = packBlockDelta(cellIndex(...low), Block.Air)
  const drained = packFlowDelta(cellIndex(...low), Block.Air)
  const water = packFlowDelta(cellIndex(...corner), flowingWater(4))
  const deltas = [placed, removed, drained, water]
  expect(deltaArray(deltas)).toEqual(Float64Array.from(deltas))
  expect(deltas.every(delta => deltaFitsIsland(delta, world.width, world.depth))).toBe(true)
  expect(deltaFitsIsland(placed, 10000, 2048)).toBe(false)
  expect(unpackDelta(placed)).toEqual({ index: cellIndex(...corner), kind: 'block', id: Block.Boards })
  expect(unpackDelta(drained)).toEqual({ index: cellIndex(...low), kind: 'flow', id: Block.Air })
  expect(unpackDelta(water).kind).toBe('flow')

  const record: RoomRecord = { code: world.id, seed: world.seed, generator: GENERATOR_VERSION, width: 10000, depth: 6144,
    shape: 'oval', biome: 'temperate', time: 79, deltas: [placed, removed], fires: [] }
  const result = decodeRoom(record.code, JSON.stringify({ ...record, format: 1 }))
  expect(result).toMatchObject({ recovered: false, record })
  const restored = new World(record.code, record.seed, result.record.deltas, GENERATOR_VERSION, true,
    undefined, record.width, record.shape, record.biome, record.depth)
  const column = restored.request(chunkOf(corner[0]), chunkOf(corner[2]))
  restored.acceptData(column.x, column.z, column.revision, restored.terrain.generate(column.x, column.z))
  expect(restored.baseAt(...corner)).toBe(Block.Boards)
})

test('alpine crests stay elevated for kilometres and remain below the build ceiling', () => {
  const seed = 'alpen:Hochgrat'
  const region = new Terrain(seed, GENERATOR_VERSION, 10000, 'oval', 'alpen', 6144)
  const small = new Terrain(seed, GENERATOR_VERSION, 512, 'oval', 'alpen')
  const range = (terrain: Terrain) => {
    const outline = new IslandShape(seedHash(seed), terrain.width, terrain.shape, terrain.depth)
    const path = mountainSpine(outline, peakSite(outline, outline.point(-.38, -.32)), Math.min(62, 25 * Math.sqrt(outline.scale)))
    let highest = 0, length = 0, lowest = HEIGHT
    for (const [i, from] of path.slice(0, -1).entries()) {
      const to = path[i + 1]
      length += Math.hypot(to[0] - from[0], to[1] - from[1])
      for (let n = 0; n <= 8; n++) {
        const y = terrain.surface(Math.round(from[0] + (to[0] - from[0]) * n / 8), Math.round(from[1] + (to[1] - from[1]) * n / 8))
        highest = Math.max(highest, y)
        lowest = Math.min(lowest, y)
      }
    }
    return { highest, length, lowest }
  }
  const high = range(region), low = range(small)
  expect(high.length).toBeGreaterThan(4000)
  expect(high.lowest).toBeGreaterThan(200)
  expect(high.highest).toBeGreaterThan(low.highest + 300)
  expect(high.highest).toBeLessThanOrEqual(HEIGHT - 64)
})

test('regional overview and map stay bounded and project the shorter axis correctly', () => {
  const terrain = new Terrain('alpen:Hochgrat', GENERATOR_VERSION, 10000, 'oval', 'alpen', 6144)
  const overview = terrainOverview(terrain, new Uint8Array(8192).fill(120), 'standard')
  expect(overview.side).toBeGreaterThan(overview.rows)
  expect(overview.depth).toHaveLength(overview.side * overview.rows)
  expect(overview.depth.length).toBeLessThan(300_000)
  const { appearance, edges } = overview
  expect([edges.side, edges.rows]).toEqual([overview.side, overview.rows])
  expect((appearance.side - 1) * appearance.spacing).toBe((edges.side - 1) * edges.step)
  expect((appearance.rows - 1) * appearance.spacing).toBe((edges.rows - 1) * edges.step)
  expect(overview.positions.every(Number.isFinite)).toBe(true)
  const map = islandMapData(terrain)
  expect([map.side, map.rows]).toEqual([512, 315])
  const copy = islandMapWithBuildings(map, terrain.width, [[cellIndex(terrain.maxX, HEIGHT - 1, terrain.maxZ), Block.Boards]], terrain.depth)
  expect(copy.slice(-4)).not.toEqual(map.pixels.slice(-4))

  const coverage = new LodCoverage()
  coverage.reset(terrain.width, terrain.depth)
  expect(coverage.setColumn(chunkOf(terrain.maxX), chunkOf(terrain.maxZ), true)).toBe(true)
  expect(coverage.setColumn(chunkOf(terrain.maxX), chunkOf(terrain.maxZ) + 1, true)).toBe(false)
  expect(coverage.update()).toBe(true)
  expect(coverage.mask.value?.image).toMatchObject({ width: terrain.width / SIZE, height: terrain.depth / SIZE })
  expect(coverage.columns.at(-1)).toBe(255)
  expect(coverage.edge.value?.image.data?.at(-1)).toBeGreaterThan(128)
}, 10000)
