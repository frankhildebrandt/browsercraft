import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { DockLayout } from '../src/world/dock'
import { cellCoordinates, chunkOf, columnIndex, localOf, WIDE_TRAILS_GENERATOR_VERSION } from '../src/world/grid'
import { WATERLINE } from '../src/world/ocean'
import { Terrain } from '../src/world/terrain'
import { TownRoads } from '../src/world/town-roads'
import { World } from '../src/world/world'

const harbor = (index: number) => {
  const seed = `alpen:Hafen ${index}`
  const terrain = new Terrain(seed, WIDE_TRAILS_GENERATOR_VERSION, 1024, 'oval', 'alpen')
  const dock = new DockLayout(seed, (x, z) => terrain.surface(x, z), terrain.depth)
  return { terrain, dock }
}

test('alpine docks vary independently of inland peak height', () => {
  const profiles = new Set<string>()
  let flat = 0, high = 0, tallPeaks = 0
  for (let i = 0; i < 20; i++) {
    const { terrain, dock } = harbor(i)
    profiles.add(terrain.harborProfile!)
    expect(dock.atLanding(dock.position)).toBe(true)
    const shore = Math.floor(dock.position[2]) - 24
    let waterfront = 0, highest = 0
    for (let z = shore - 66; z <= shore; z += 6) for (let x = -48; x <= 48; x += 6) {
      waterfront = Math.max(waterfront, terrain.surface(x, z))
    }
    for (let z = terrain.minZ; z < terrain.maxZ; z += 32) for (let x = terrain.minX; x < terrain.maxX; x += 32) {
      highest = Math.max(highest, terrain.surface(x, z))
    }
    if (waterfront <= WATERLINE + 34) flat++
    if (waterfront >= WATERLINE + 84) high++
    expect(highest).toBeGreaterThan(120)
    if (highest > 230) tallPeaks++
  }
  expect(profiles).toEqual(new Set(['Flache Küste', 'Sanfte Küstenhügel', 'Talbucht', 'Felsbucht']))
  expect(flat).toBeGreaterThan(10)
  expect(high).toBeGreaterThan(0)
  expect(high).toBeLessThan(flat)
  expect(tallPeaks).toBeGreaterThan(6)
  expect(tallPeaks).toBeLessThan(20)
})

test('mountain islands move their landing toward an open view and keep the same berth in every chunk order', () => {
  const seed = 'alpen:Graubünden-1~reich'
  const world = new World('dock-view', seed, [], undefined, true, undefined, 768, 'oval')
  const previous = new Terrain(seed, WIDE_TRAILS_GENERATOR_VERSION, 768, 'oval')
  const forwardSlope = (terrain: Terrain) => {
    const [x, y, z] = terrain.dock.position.map(Math.floor)
    return Math.max(...[38, 49, 63, 82, 103, 132].map(distance =>
      (terrain.surface(x, z - distance) - y) / distance))
  }
  expect(previous.dock.centerX).toBe(0)
  expect(world.dock.centerX).not.toBe(0)
  expect(forwardSlope(world.terrain)).toBeLessThan(forwardSlope(previous) / 2)
  expect(world.dock.position).toEqual(new Terrain(seed, undefined, 768, 'oval').dock.position)
  const [x, y, z] = world.dock.position.map(Math.floor)
  const cx = chunkOf(x), cz = chunkOf(z)
  const column = world.request(cx, cz)
  world.acceptData(cx, cz, column.revision, world.terrain.generate(cx, cz))
  expect(world.dock.atLanding(world.dock.position)).toBe(true)
  expect(world.dock.moored[0]).toBe(world.dock.position[0])
  expect(world.baseAt(x, y - 1, z)).toBe(Block.Dock)
  expect(world.baseAt(x, y, z)).toBe(Block.Air)
  expect([...world.dock.constructionBlocks()].some(([id]) => cellCoordinates(id).join() === [x, y - 1, z].join())).toBe(true)
  expect(world.terrain.prefabs.every(prefab => !world.terrain.reservesDock(
    prefab.minX, prefab.maxX, prefab.minZ, prefab.maxZ))).toBe(true)
})

test('large Urban islands have more construction and support distinct settlements', () => {
  const small = new Terrain('urban:Quartier 4', undefined, 256, 'oval', 'urban')
  const large = new Terrain('urban:Quartier 4', undefined, 2048, 'wild', 'urban')
  expect(small.urban!.districts).toHaveLength(1)
  expect(large.urban!.districts.length).toBeGreaterThan(1)
  const buildings = (terrain: Terrain) => terrain.prefabs.filter(p => p.design.site === 'urban')
  expect(buildings(large).length).toBeGreaterThan(buildings(small).length * 2)
  for (const district of large.urban!.districts) {
    expect(buildings(large).some(p => p.configuration.get('Ort') === district.title && p.design.family === 'town-housing')).toBe(true)
  }
  expect(new Terrain('urban:Quartier 0', undefined, 2048, 'wild', 'urban').urban!.districts).toHaveLength(1)
})

test('an intercity road is paved, dry and continuous through the generated chunks', () => {
  const create = () => new Terrain('urban:Quartier 4', undefined, 1024, 'oval', 'urban')
  const terrain = create()
  const { districts, roads } = terrain.urban!
  const [road] = roads.paths
  expect(road).toBeDefined()
  const [fromX, , fromZ] = road[0], [toX, , toZ] = road.at(-1)!
  expect(terrain.urban!.districtAt(fromX, fromZ)).toBe(districts[0])
  expect(terrain.urban!.districtAt(toX, toZ)).toBe(districts[1])

  const samples: [number, number, number][] = []
  for (let i = 1; i < road.length; i++) {
    const [x, , z] = road[i - 1], [nx, , nz] = road[i]
    const size = Math.ceil(Math.hypot(nx - x, nz - z) * 2)
    for (let step = 0; step <= size; step++) {
      const px = Math.round(x + (nx - x) * step / size), pz = Math.round(z + (nz - z) * step / size)
      const [height, block] = terrain.sampleSurface(px, pz)
      expect(block).toBe(Block.Asphalt)
      expect(height).toBeGreaterThan(terrain.waterlineAt(px, pz))
      const last = samples.at(-1)
      if (last) expect(Math.abs(height - last[1])).toBeLessThanOrEqual(1)
      samples.push([px, height, pz])
    }
  }
  const chunks = new Set(samples.map(([x, , z]) => `${chunkOf(x)},${chunkOf(z)}`))
  expect(chunks.size).toBeGreaterThan(5)
  const generate = (terrain: Terrain, order: string[]) => new Map(order.map(key => {
    const [cx, cz] = key.split(',').map(Number)
    return [key, terrain.generate(cx, cz)]
  }))
  const forward = generate(terrain, [...chunks]), backward = generate(create(), [...chunks].reverse())
  expect(forward).toEqual(backward)
  for (const [x, y, z] of samples) {
    expect(forward.get(`${chunkOf(x)},${chunkOf(z)}`)![columnIndex(localOf(x), y, localOf(z))]).toBe(Block.Asphalt)
    expect(forward.get(`${chunkOf(x)},${chunkOf(z)}`)![columnIndex(localOf(x), y + 1, localOf(z))]).toBe(Block.Air)
  }
})

test('road alignments share junctions only at compatible grades', () => {
  const network = new TownRoads([[[0, 38, -24], [0, 38, 24]]])
  expect(network.accepts([[-20, 38, 0], [20, 38, 0]])).toBe(true)
  expect(network.accepts([[-20, 44, 0], [20, 44, 0]])).toBe(false)
  expect(network.accepts([[-20, 44, 40], [20, 44, 40]])).toBe(true)
})
