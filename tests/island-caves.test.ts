import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { Block } from '../src/world/block-ids'
import { columnVoxel } from '../src/world/column-voxels'
import { GeneratedColumns } from '../src/world/generated-columns'
import { ALPINE_EXPEDITIONS_GENERATOR_VERSION, SIZE, chunkOf, columnIndex, columnKey, localOf, sameCell, type Vec3 } from '../src/world/grid'
import { islandTrailChart } from '../src/world/island-trail-chart'
import { Terrain } from '../src/world/terrain'
import { World } from '../src/world/world'

const survey = (biome: 'temperate' | 'rotbruch', seed: string) => new Terrain(`${biome}:${seed}~reich`, undefined, 512, 'oval', biome)

function readTerrain(terrain: Terrain) {
  const loaded = new Map<string, ReturnType<Terrain['generateColumn']>>()
  return (x: number, y: number, z: number) => {
    const cx = chunkOf(x), cz = chunkOf(z), key = columnKey(cx, cz)
    if (!loaded.has(key)) loaded.set(key, terrain.generateColumn(cx, cz))
    const column = loaded.get(key)!
    return columnVoxel({ ...column, oceanFloor: column.oceanFloor ?? undefined }, localOf(x), y, localOf(z))
  }
}

test('an exposed cave entrance has a signed path from the dock and a walkable opening', () => {
  const terrain = survey('temperate', 'Schacht')
  const [entrance] = terrain.caveEntrances
  expect(entrance).toBeDefined()
  const route = terrain.accessRoutes.find(route => route.name === entrance.name)
  expect(route?.local).toBeUndefined()
  expect(sameCell(route!.path.at(-1)!, entrance.approach)).toBe(true)
  expect(islandTrailChart(terrain, []).signs.some(sign =>
    sign.directions.some(direction => direction.name === entrance.name))).toBe(true)

  const [x, y, z] = entrance.opening
  const column = terrain.generate(chunkOf(x), chunkOf(z))
  const read = (height: number) => column[columnIndex(localOf(x), height, localOf(z))]
  expect(read(y + 1)).toBe(Block.Air)
  expect(read(y + 2)).toBe(Block.Air)
  expect(read(y)).not.toBe(Block.Air)
  expect(terrain.sampleSurface(x, z)[0]).toBe(y)
})

test('the section open to the sky leads through rock into a connected cave chamber', () => {
  const terrain = survey('temperate', 'Schacht')
  const [mouth] = terrain.caveEntrances
  const [startX, floor, startZ] = mouth.opening
  const start: Vec3 = [startX, floor + 1, startZ]
  const read = readTerrain(terrain)
  const pending = [start], seen = new Set([start.join()])
  const steps: Vec3[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
  let reachedChamber = false
  for (let i = 0; i < pending.length && !reachedChamber; i++) {
    const [x, y, z] = pending[i]
    reachedChamber = x >= startX + 24 && y < floor - 10 && read(x, y + 10, z) !== Block.Air
    for (const [dx, dy, dz] of steps) {
      const next: Vec3 = [x + dx, y + dy, z + dz]
      const [nx, ny, nz] = next, key = next.join()
      if (nx < startX || nx > startX + 38 || ny < floor - 24 || ny > floor + 1 ||
        Math.abs(nz - startZ) > 16 || seen.has(key)) continue
      seen.add(key)
      if (read(...next) === Block.Air) pending.push(next)
    }
  }
  expect(reachedChamber).toBe(true)
})

test('digging below the surface can reach a freshwater chamber that survives unloading', () => {
  const seed = 'mondseen:Quelltiefe~reich'
  const world = new World('caves', seed, [], undefined, true, undefined, 512, 'oval', 'mondseen')
  let pool: [number, number, number] | undefined
  for (let cz = -4; cz <= 4 && !pool; cz++) for (let cx = -4; cx <= 4 && !pool; cx++) {
    const generated = world.terrain.generateColumn(cx, cz)
    for (const [cy, section] of generated.sections ?? []) {
      const cell = section.indexOf(Block.Water)
      if (cell === -1 || cy >= 0) continue
      pool = [cx * SIZE + cell % SIZE, cy * SIZE + Math.floor(cell / SIZE ** 2), cz * SIZE + Math.floor(cell / SIZE) % SIZE]
      break
    }
  }
  expect(pool).toBeDefined()
  const [x, y, z] = pool!
  const cx = chunkOf(x), cz = chunkOf(z)
  const request = world.request(cx, cz)
  const { data, oceanFloor, sections } = world.terrain.generateColumn(cx, cz)
  const cache = new GeneratedColumns()
  const key = columnKey(cx, cz)
  cache.remember(key, { data, oceanFloor, sections })
  expect(world.acceptData(cx, cz, request.revision, data, oceanFloor, sections)).toBe(true)
  expect(world.read(x, y, z)).toBe(Block.Water)
  expect(world.skyColumn(x, z).roof).toBeGreaterThan(y + 8)
  const wall = Array.from({ length: 12 }, (_, offset) => y - offset - 1)
    .find(height => blocks[world.read(x, height, z)]?.solid)!
  const original = world.read(x, wall, z)
  expect(world.set(x, wall, z, Block.Air)).toBe(true)
  const pristine = cache.get(key)!
  const rebuilt = { data: pristine.data, oceanFloor: pristine.oceanFloor ?? undefined, sections: pristine.sections! }
  expect(columnVoxel(rebuilt, localOf(x), wall, localOf(z))).toBe(original)
  world.remove(cx, cz)
  const following = world.request(cx, cz)
  expect(world.acceptData(cx, cz, following.revision, world.terrain.generate(cx, cz))).toBe(true)
  expect(world.read(x, y, z)).toBe(Block.Water)
  expect(world.read(x, wall, z)).toBe(Block.Air)
})

test('volcanic caverns have deep lava and generate the same voxels in either chunk order', () => {
  const a = survey('rotbruch', 'Basaltschacht'), b = survey('rotbruch', 'Basaltschacht')
  const coordinates: [number, number][] = []
  for (let z = -3; z <= 3; z++) for (let x = -3; x <= 3; x++) coordinates.push([x, z])
  const columns = new Map(coordinates.map(([x, z]) => [columnKey(x, z), a.generateColumn(x, z)]))
  const lava = [...columns.entries()].filter(([, { sections }]) => [...sections.values()].some(section => section.includes(Block.Lava)))
  expect(lava.length).toBeGreaterThan(1)
  for (const [x, z] of coordinates.reverse()) {
    const actual = b.generateColumn(x, z), expected = columns.get(columnKey(x, z))!
    expect(actual.sections).toEqual(expected.sections)
  }
  const [x, z] = lava[0][0].split(',').map(Number)
  const legacy = new Terrain(a.biome + ':Basaltschacht~reich', ALPINE_EXPEDITIONS_GENERATOR_VERSION, 512, 'oval', a.biome)
  expect(legacy.caveEntrances).toEqual([])
  expect(legacy.generateColumn(x, z).sections.size).toBe(0)
})

test('a temperate island can hide a real timber and rail mine underground', () => {
  const terrain = survey('temperate', 'Schacht')
  const underground = []
  for (let z = -3; z <= 3; z++) for (let x = -3; x <= 3; x++) {
    underground.push(...terrain.generateColumn(x, z).sections.values())
  }
  expect(underground.some(section => section.includes(Block.MineTrack) && section.includes(Block.LarchLog))).toBe(true)
})
