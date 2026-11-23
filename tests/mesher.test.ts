import { expect, test } from 'vitest'
import { meshColumn } from '../src/world/mesher'
import { Block } from '../src/world/blocks'
import { AREA, HEIGHT, SIZE, columnIndex } from '../src/world/grid'
import type { SurfaceMesh } from '../src/world/mesher'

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

test('water surface vertices carry the depth of the liquid beneath them', () => {
  const data = new Uint16Array(AREA * HEIGHT)
  data[columnIndex(5, 13, 6)] = Block.Stone
  for (let y = 14; y <= 16; y++) data[columnIndex(5, y, 6)] = Block.Water
  const water = meshColumn(data, [])[1].water!
  const topDepths = Array.from(water.depth).filter((_, index) => water.normals[index * 3 + 1] === 1)
  expect(topDepths).toEqual([3, 3, 3, 3])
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
