import { expect, test } from 'vitest'
import frostfjord from '../scenes/frostfjord'
import { Block } from '../src/world/block-ids'
import { AREA, SIZE, columnIndex } from '../src/world/grid'
import { meshColumnAt } from '../src/world/mesh/neighborhood'
import { meshColumn } from '../src/world/mesher'
import { World } from '../src/world/world'
import { flowingWater, MESH_NEIGHBORS, waterHeight, waterStrength } from '../src/world/water-level'
import { ColumnSkylight, skyExposure } from '../src/world/skylight'
import { waterSurfaceAt } from '../src/world/water-surface'
import { OCEAN_SURFACE, WATERLINE } from '../src/world/ocean'
import { UnderwaterView } from '../src/render/underwater'

test('ice floats, the liquid meets the ice, and breaking the surface adds no water', () => {
  const world = new World('frost', 'frostfjord:Kiesel', [], undefined, true, undefined, 256)
  const data = new Uint16Array(AREA * SIZE).fill(Block.Stone)
  for (const x of [7, 8]) {
    for (const y of [5, 6]) data[columnIndex(x, y, 8)] = Block.Water
    data[columnIndex(x, 7, 8)] = Block.Ice
    for (let y = 8; y < SIZE; y++) data[columnIndex(x, y, 8)] = Block.Air
  }
  world.acceptData(0, 0, world.request(0, 0).revision, data)
  world.gravity.advance(.1)
  expect(world.read(8, 7, 8)).toBe(Block.Ice)
  expect(world.submerged(8.5, 6.99, 8.5)).toBe(true)
  const light = skyExposure(world.skyColumn(8, 8), 6.99)
  expect(light).toBeGreaterThan(.35)
  expect(light).toBeLessThan(.5)
  const before = meshColumn(world.meshData(0, 0)!, []).find(section => section.y === 0)?.water
  expect(before).toBeUndefined()

  const volume = () => [7, 8].flatMap(x => [5, 6, 7, 8].map(y => waterStrength(world.voxelAt(x, y, 8))))
    .reduce((sum, strength) => sum + strength, 0)
  const initial = volume()
  expect(world.set(7, 7, 8, Block.Air)).toBe(true)
  for (let tick = 0; tick < 5; tick++) {
    world.gravity.advance(.1)
    world.water.advance(.1)
  }
  expect(world.read(8, 7, 8)).toBe(Block.Ice)
  expect(volume()).toBe(initial)
  const surface = meshColumn(world.meshData(0, 0)!, []).find(section => section.y === 0)?.water
  expect(surface?.positions.length).toBeGreaterThan(0)
  expect(surface?.positions.some((v, i) => i % 3 === 1 && v === 7)).toBe(true)
  expect(world.submerged(7.99, 6.97, 8.5)).toBe(true)
  expect(world.submerged(7.01, 6.97, 8.5)).toBe(true)
  expect(world.submerged(7.01, 7, 8.5)).toBe(false)
})

test('exposed water keeps its own lighting along the edge of overhanging ice', () => {
  const data = new Uint16Array(AREA * SIZE)
  data[columnIndex(4, 6, 7)] = Block.Water
  data[columnIndex(5, 8, 7)] = Block.Ice
  const water = meshColumn(data, [])[0].water!
  const edge = water.indices.filter(i => water.positions[i * 3] === 5 && water.normals[i * 3] === 1)
  expect(edge).toHaveLength(6)
  expect(edge.every(i => water.skylight![i] >= 250)).toBe(true)
})

test('shore ice stays afloat on partial water and resurfacing preserves a stored water level', () => {
  const world = new World('shore', 'frostfjord:Kiesel', [], undefined, true, undefined, 256)
  const voxels = new Uint16Array(AREA * SIZE).fill(Block.Stone)
  for (const x of [7, 8]) {
    for (let y = 5; y < SIZE; y++) voxels[columnIndex(x, y, 8)] = Block.Air
  }
  voxels[columnIndex(7, 6, 8)] = Block.Ice
  voxels[columnIndex(8, 7, 8)] = Block.Water
  world.acceptData(0, 0, world.request(0, 0).revision, voxels)
  expect(world.writeFlow(7, 5, 8, flowingWater(32))).toBe(true)
  expect(world.writeFlow(7, 7, 8, flowingWater(16))).toBe(true)
  const total = () => [7, 8].flatMap(x => [5, 6, 7].map(y => waterStrength(world.voxelAt(x, y, 8))))
    .reduce((sum, amount) => sum + amount, 0)
  const initial = total()
  expect(world.gravity.advance(.1, ([x, y]) => x === 7 && y === 7)).toBe(false)
  expect(world.read(7, 6, 8)).toBe(Block.Ice)
  expect(world.gravity.advance(.1)).toBe(true)
  expect(world.read(7, 7, 8)).toBe(Block.Ice)
  expect(total()).toBe(initial)
  expect(waterStrength(world.voxelAt(7, 6, 8))).toBe(16)
  expect(7 + waterSurfaceAt(world.voxelAt, 8.5, 7, 8.5)).toBe(8)
  expect(world.gravity.advance(.1)).toBe(false)
  expect(world.read(7, 7, 8)).toBe(Block.Ice)
})

test('the water mesh reads the correct neighbor at every chunk corner', () => {
  const columns = MESH_NEIGHBORS.map(([x, z]) => Uint16Array.of(4 + x + z * 3))
  const center = Uint16Array.of(4)
  for (const x of [-1, 0, 1]) for (const z of [-1, 0, 1]) {
    const column = meshColumnAt(center, columns, x * SIZE, z * SIZE)
    expect(column).toEqual(Uint16Array.of(4 + x + z * 3))
  }
})

test('a trench in Frostfjord has a single waterline at the ice and across chunks', () => {
  const { scene: { world }, report } = frostfjord()
  expect(report.differences).toEqual([])
  expect(report.measurements.abgebautesEis).toBe(36)
  const rowHeights = []
  const renderHeights = []
  for (const x of [42.2, 47.99, 48.01, 50.8]) for (const z of [141.01, 142.5, 143.99]) {
    rowHeights.push(WATERLINE - 1 + waterSurfaceAt(world.voxelAt, x, WATERLINE - 1, z))
    expect(world.submerged(x, WATERLINE - .001, z)).toBe(true)
    expect(world.submerged(x, WATERLINE, z)).toBe(false)
  }
  for (const x of [2, 3]) {
    const z = 8
    const meshes = meshColumn(world.meshData(x, z)!,
      MESH_NEIGHBORS.map(([dx, dz]) => world.meshData(x + dx, z + dz)), x, z, world.width)
    for (const { y, water } of meshes) {
      if (!water || y < 0) continue
      for (let i = 0; i < water.positions.length; i += 3) {
        const wx = water.positions[i] + x * SIZE
        const wz = water.positions[i + 2] + z * SIZE
        if (water.normals[i + 1] === 1 && wx > 40 && wx < 52 && wz >= 141 && wz <= 144) {
          renderHeights.push(y + water.positions[i + 1])
        }
      }
    }
  }
  expect(rowHeights).toHaveLength(12)
  expect(renderHeights.length).toBeGreaterThan(0)
  expect(new Set([...rowHeights, ...renderHeights])).toEqual(new Set([WATERLINE]))
  expect(WATERLINE + waterSurfaceAt(world.voxelAt, 600.5, WATERLINE, 0.5)).toBe(OCEAN_SURFACE)

  const view = new UnderwaterView()
  view.update([47.99, WATERLINE - .03, 141.01], true, 1, 1, 1, world)
  expect(view.surface.value).toBe(WATERLINE)
  expect(view.depth.value).toBeCloseTo(.03)
})

test('a lowered water surface continues beneath an ice overhang', () => {
  const voxels = new Uint16Array(AREA * SIZE).fill(Block.Stone)
  const water = flowingWater(24)
  voxels[columnIndex(7, 6, 8)] = voxels[columnIndex(8, 6, 8)] = water
  for (let y = 7; y < SIZE; y++) voxels[columnIndex(7, y, 8)] = voxels[columnIndex(8, y, 8)] = Block.Air
  voxels[columnIndex(8, 7, 8)] = Block.Ice
  const surface = meshColumn(voxels, [])[0].water!
  expect(surface.indices).toHaveLength(12)
  expect(surface.normals.filter((_, i) => i % 3 === 1).every(y => y === 1)).toBe(true)
  expect(surface.positions.filter((_, i) => i % 3 === 1).every(y =>
    Math.abs(y - (6 + waterHeight(water))) < 1e-6)).toBe(true)
  expect(surface.positions.filter((_, i) => i % 3 === 0)).toContain(9)
  const atX = (x: number) => surface.skylight!.filter((_, i) => surface.positions[i * 3] === x)
  expect([...atX(7)]).toEqual([255, 255])
  expect([...atX(8)]).toEqual([181, 181, 181, 181])
  expect([...atX(9)]).toEqual([107, 107])
})

test('light passes through stacked ice but stops at rock', () => {
  const data = new Uint16Array(AREA * SIZE)
  data[columnIndex(3, 4, 3)] = Block.Stone
  data[columnIndex(3, 11, 3)] = Block.Ice
  data[columnIndex(3, 12, 3)] = Block.Ice
  const column = new ColumnSkylight(data).at(3, 3)
  expect(skyExposure(column, 13)).toBe(1)
  expect(skyExposure(column, 12)).toBeCloseTo(.42)
  expect(skyExposure(column, 10)).toBeCloseTo(.42 ** 2)
  expect(skyExposure(column, 3)).toBe(0)
})
