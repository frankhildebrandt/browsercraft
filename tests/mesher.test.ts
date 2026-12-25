import { expect, test } from 'vitest'
import { meshColumn } from '../src/world/mesher'
import { Block } from '../src/world/blocks'
import { AREA, HEIGHT, SIZE, columnIndex } from '../src/world/grid'
import type { SurfaceMesh, WaterMesh } from '../src/world/mesher'
import { WATERLINE } from '../src/world/ocean'
import { meshLayers } from '../src/world/mesh/priority'
import { flowingWater, RIVER_WATER } from '../src/world/water-level'
import { waterSurfaceAt } from '../src/world/water-surface'

function waterEdge(mesh: WaterMesh, x: number, z: number) {
  return Array.from(mesh.depth).flatMap((depth, i) => {
    const p = i * 3
    return mesh.normals[p + 1] === 1 && mesh.positions[p] === x && mesh.positions[p + 2] === z
      ? [{ height: mesh.positions[p + 1], depth, flow: [...mesh.flow.slice(p, p + 3)] }] : []
  })
}

test('initial and deferred passes preserve the full mesh and prioritize deep cave starts', () => {
  const surface = new Uint16Array(AREA * SIZE * 5).fill(Block.Stone)
  const cave = new Uint16Array(AREA * SIZE).fill(Block.Stone)
  cave[columnIndex(9, 4, 9)] = Block.Air
  const data = { data: surface, sections: new Map([[-8, cave]]) }
  const onLand = meshLayers(data, [], 82)
  expect(onLand.surface[0]).toBe(4)
  expect(onLand.surface).not.toContain(-8)
  expect(onLand.depth).toContain(-8)
  const inCave = meshLayers(data, [], -8 * SIZE + 4)
  expect(inCave.surface).toContain(-8)
  const complete = meshColumn(data, [])
  const split = [...meshColumn(data, [], 0, 0, undefined, onLand.surface),
    ...meshColumn(data, [], 0, 0, undefined, onLand.depth)].sort((a, b) => a.y - b.y)
  expect(split).toEqual(complete)
})

test('ground below a continuous floating deck is included on the first pass, even from its roof', () => {
  const ground = 39, deck = 147
  const column = new Uint16Array((deck + 1) * AREA)
  column.fill(Block.Stone, 0, (ground + 1) * AREA)
  column.fill(Block.Marble, (deck - 3) * AREA)
  const { surface } = meshLayers(column, [column, column, column, column], deck + 2)
  expect(surface).toContain(Math.floor(ground / SIZE))
  expect(surface).toContain(Math.floor(deck / SIZE))
  const groundMesh = meshColumn(column, [column, column, column, column], 0, 0, undefined, surface)
    .find(section => section.y === Math.floor(ground / SIZE) * SIZE)
  expect(groundMesh?.land?.indices.length).toBeGreaterThan(0)
})

test('a neighbor hides the shared seam face and unloading restores it', () => {
  const here = new Uint16Array(AREA * HEIGHT)
  const east = here.slice()
  here[columnIndex(15, 20, 4)] = Block.Stone
  east[columnIndex(0, 20, 4)] = Block.Stone
  expect(meshColumn(here, [])[0].land?.indices.length).toBe(36)
  expect(meshColumn(here, [undefined, east])[0].land?.indices.length).toBe(30)
  expect(meshColumn(here, [])[0].land?.indices.length).toBe(36)
})

test('water is separate and solid faces remain visible through it', () => {
  const data = new Uint16Array(AREA * HEIGHT)
  data[columnIndex(4, 15, 5)] = Block.Stone
  data[columnIndex(4, 16, 5)] = Block.Water
  const [lower, upper] = meshColumn(data, [])
  expect(lower.land?.indices.length).toBe(36)
  expect(upper.land).toBeUndefined()
  expect(upper.water?.indices.length).toBe(30)
})

test.each([
  { pane: Block.ClearBasaltWindow, offset: [0, 0, 1] },
  { pane: Block.ClearBasaltWindow + 1, offset: [1, 0, 0] },
  { pane: Block.RoofSkylight, offset: [0, 1, 0] },
])('wet glazing $pane leaves a view through the pane and keeps the exposed water faces', ({ pane, offset }) => {
  const data = new Uint16Array(AREA * SIZE)
  data[columnIndex(6, 8, 6)] = pane
  const dry = meshColumn(data, [])[0].glass!
  const [dx, dy, dz] = offset
  data[columnIndex(6 + dx, 8 + dy, 6 + dz)] = Block.Water
  const { water, glass } = meshColumn(data, [])[0]
  expect(glass!.positions).toEqual(dry.positions)
  expect(glass!.colors[0]).toBeLessThan(dry.colors[0])
  expect(water!.indices).toHaveLength(30)
  data[columnIndex(6, 8, 6)] = Block.Air
  expect(meshColumn(data, [])[0].water!.indices).toHaveLength(36)
})

test('a tipped pane and a half-full channel both retain the visible waterline', () => {
  const data = new Uint16Array(AREA * SIZE)
  data[columnIndex(6, 8, 6)] = Block.ClearBasaltWindow
  data[columnIndex(6, 8, 7)] = flowingWater(32)
  expect(meshColumn(data, [])[0].water!.indices).toHaveLength(36)
  data[columnIndex(6, 8, 6)] = Block.ClearBasaltWindow + 1
  data[columnIndex(6, 8, 7)] = Block.Water
  expect(meshColumn(data, [])[0].water!.indices).toHaveLength(36)
})

test('water surface vertices carry the depth of the liquid beneath them', () => {
  const data = new Uint16Array(AREA * HEIGHT)
  data[columnIndex(5, 13, 6)] = Block.Stone
  for (let y = 14; y <= 16; y++) data[columnIndex(5, y, 6)] = Block.Water
  const water = meshColumn(data, [])[1].water!
  const topDepths = Array.from(water.depth).filter((_, index) => water.normals[index * 3 + 1] === 1)
  expect(topDepths).toEqual([3, 3, 3, 3])
})

test('still river water that hangs above more of itself is drawn as a fall, a low bank is not', () => {
  const sides = (depth: number) => {
    const data = new Uint16Array(AREA * SIZE * 2)
    for (let y = 8; y < 8 + depth; y++) data[columnIndex(8, y, 8)] = RIVER_WATER
    const mesh = meshColumn(data, []).find(section => section.water)!.water!
    return Array.from(mesh.depth, (_, i) => i * 3).filter(p => mesh.normals[p + 1] === 0)
      .map(p => [mesh.positions[p + 1], mesh.flow[p + 2]])
  }
  expect(sides(1).every(([, splash]) => splash === 0)).toBe(true)
  const falling = sides(6).filter(([y]) => y > 8 && y < 13)
  expect(falling.length).toBeGreaterThan(0)
  expect(falling.every(([, splash]) => splash === 1)).toBe(true)
})

test('flow and transparency meet at the same water corners across a chunk seam', () => {
  const west = new Uint16Array(AREA * SIZE * 2), east = west.slice()
  for (let z = 7; z <= 8; z++) {
    west[columnIndex(SIZE - 1, 15, z)] = Block.Water
    west[columnIndex(SIZE - 1, 16, z)] = flowingWater(48)
    east[columnIndex(0, 16, z)] = flowingWater(16)
  }
  const sample = (data: Uint16Array, neighbors: Array<Uint16Array | undefined>, cx: number, edge: number) => {
    const mesh = meshColumn(data, neighbors, cx, 0).find(section => section.y === SIZE)!.water!
    return waterEdge(mesh, edge, 8)
  }
  const expected = { height: .5, depth: 1, flow: [1, 0, 0] }
  expect(sample(west, [undefined, east], -1, SIZE)).toEqual([expected, expected])
  expect(sample(east, [west], 0, 0)).toEqual([expected, expected])
})

test('a draining surface ramps into the lower water across horizontal and vertical chunk seams', () => {
  const west = new Uint16Array(AREA * SIZE * 2), east = west.slice()
  for (let z = 7; z <= 8; z++) {
    west[columnIndex(SIZE - 1, 15, z)] = Block.Water
    west[columnIndex(SIZE - 1, 16, z)] = flowingWater(48)
    east[columnIndex(0, 15, z)] = flowingWater(32)
  }
  const high = meshColumn(west, [undefined, east], -1, 0).find(section => section.y === SIZE)!.water!
  const low = meshColumn(east, [west], 0, 0).find(section => section.y === 0)!.water!
  const fromAbove = waterEdge(high, SIZE, 8), fromBelow = waterEdge(low, 0, 8)
  expect(fromAbove).toHaveLength(2)
  expect(fromAbove).toEqual(fromBelow.map(vertex => ({ ...vertex, height: vertex.height - SIZE })))
  expect(fromAbove.every(vertex => vertex.height === 0)).toBe(true)
  expect(Array.from(high.depth).some((_, i) => high.normals[i * 3] === 1 && high.positions[i * 3] === SIZE)).toBe(false)

  const read = (x: number, y: number, z: number) => (x < 0 ? west : east)[columnIndex((x + SIZE) % SIZE, y, z)] ?? Block.Air
  expect(waterSurfaceAt(read, -.5, SIZE, 7.5)).toBe(.75)
  expect(waterSurfaceAt(read, -.01, SIZE, 7.5)).toBeCloseTo(.015)
})

test('open sea uses the shared surface across unloaded neighbors and restores real water walls at obstructions', () => {
  const data = new Uint16Array(AREA * (WATERLINE + 3))
  data.fill(Block.Water, 0, (WATERLINE + 1) * AREA)
  const sea = { data, sections: new Map(), oceanFloor: new Int16Array(AREA).fill(-48) }
  const surface = (neighbors: Parameters<typeof meshColumn>[1]) => meshColumn(sea, neighbors).find(section => section.y === SIZE)!
  expect(surface([]).openSea).toBe(true)
  expect(surface([]).water?.indices.length).toBe(AREA * 6)
  const obstruction = { ...sea, data: data.slice() }
  obstruction.data[columnIndex(0, WATERLINE, 5)] = Block.Air
  expect(surface([undefined, obstruction]).openSea).toBe(false)
  expect(surface([undefined, obstruction]).water?.indices.length).toBeGreaterThan(AREA * 6)
})

test('swell is continuous at a sea chunk seam and stays level against ice', () => {
  const west = new Uint16Array(AREA * 32)
  const east = west.slice()
  for (const water of [west, east]) {
    for (let z = 5; z < 7; z++) for (let x = 0; x < SIZE; x++) {
      water[columnIndex(x, WATERLINE - 1, z)] = Block.Water
      water[columnIndex(x, WATERLINE, z)] = Block.Water
    }
  }
  const sharedCorners = (samples: Uint16Array, other: Uint16Array | undefined, x: number, boundary: number) => {
    const water = meshColumn(samples, x < 0 ? [undefined, other] : [other], x, 0)
      .find(section => section.y === SIZE)!.water!
    return Array.from(water.swell).filter((_, i) => water.normals[i * 3 + 1] === 1 &&
      water.positions[i * 3] === boundary && water.positions[i * 3 + 2] === 6)
  }
  expect(sharedCorners(west, east, -1, SIZE)).toEqual([255, 255])
  expect(sharedCorners(east, west, 0, 0)).toEqual([255, 255])
  expect(sharedCorners(west, undefined, -1, SIZE)).toEqual([255, 255])
  east[columnIndex(0, WATERLINE + 1, 5)] = Block.Ice
  expect(sharedCorners(west, east, -1, SIZE)).toEqual([0, 0])
  expect(sharedCorners(east, west, 0, 0)).toEqual([0])
})

test('terrain tint is continuous at a chunk seam', () => {
  const west = new Uint16Array(AREA * HEIGHT)
  const east = west.slice()
  west[columnIndex(SIZE - 1, 20, 4)] = Block.Meadow
  east[columnIndex(0, 20, 4)] = Block.Meadow
  const westSurface = meshColumn(west, [undefined, east], -1, 0)[0].land!
  const eastSurface = meshColumn(east, [west], 0, 0)[0].land!
  const edgeColors = (mesh: SurfaceMesh, edgeX: number) => {
    const edge = []
    for (let i = 0; i < mesh.positions.length; i += 3) {
      if (mesh.normals[i + 1] === 1 && mesh.positions[i] === edgeX) {
        edge.push([mesh.positions[i + 2], mesh.colors[i]])
      }
    }
    return edge.sort(([zA], [zB]) => zA - zB)
  }
  expect(edgeColors(westSurface, SIZE)).toHaveLength(2)
  expect(edgeColors(westSurface, SIZE)).toEqual(edgeColors(eastSurface, 0))
})

test('exposed meadow grows rooted grass while covered meadow stays bare', () => {
  const data = new Uint16Array(AREA * HEIGHT)
  data[columnIndex(4, 15, 4)] = Block.Meadow
  const mesh = meshColumn(data, [])[0]
  expect(mesh.grass?.length).toBeGreaterThan(0)
  expect(mesh.grass?.[1]).toBeCloseTo(16.004)
  data[columnIndex(4, 16, 4)] = Block.Water
  expect(meshColumn(data, [])[0].grass).toBeUndefined()
})

test('a free-standing campfire produces a model position without a full terrain cube', () => {
  const data = new Uint16Array(AREA * HEIGHT)
  data[columnIndex(15, 21, 6)] = Block.Campfire
  const [section] = meshColumn(data, [])
  expect(section.y).toBe(16)
  expect(section.campfires).toEqual(new Uint8Array([15, 5, 6, 0]))
  expect(section.land).toBeUndefined()
})

test('the rocket collision hull leaves no static terrain mesh behind at launch', () => {
  const data = new Uint16Array(AREA * SIZE * 3)
  const before = meshColumn({ data, sections: new Map() }, [])
  data[columnIndex(7, 37, 7)] = Block.Rocket
  expect(meshColumn({ data, sections: new Map() }, [])).toEqual(before)
})
