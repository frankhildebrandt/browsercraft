import { expect, test } from 'vitest'
import { Terrain } from '../src/world/terrain'
import { Block } from '../src/world/blocks'
import { chunkOf, columnIndex, localOf, SIZE } from '../src/world/grid'

test('terrain depends on seed and world coordinates, independent of load order', () => {
  const west = new Terrain('Morgenbucht')
  const east = new Terrain('Morgenbucht')
  const a = west.generate(-1, 0)
  const b = west.generate(0, 0)
  expect(east.generate(0, 0)).toEqual(b)
  expect(east.generate(-1, 0)).toEqual(a)
  expect(new Terrain('Ebenwald').generate(0, 0)).not.toEqual(b)
})

test('spawn has dry ground, free headroom and nearby resources for the complete chain', () => {
  const terrain = new Terrain('Kiesel')
  const cells = terrain.generate(0, 0)
  const ground = terrain.surface(0, 0)
  expect(cells[columnIndex(0, ground, 0)]).toBe(Block.Meadow)
  expect(cells[columnIndex(0, ground + 1, 0)]).toBe(Block.Air)
  expect(cells[columnIndex(0, ground + 2, 0)]).toBe(Block.Air)
  for (const block of [Block.Base, Block.Log, Block.Stone, Block.Ore]) expect(cells.includes(block)).toBe(true)
})

test('a tree anchored east of the seam puts leaves into the west column', () => {
  const terrain = new Terrain('Kiesel')
  const west = terrain.generate(-1, 0)
  const crown = terrain.surface(1, 7) + 5
  expect(west[columnIndex(SIZE - 1, crown - 1, 7)]).toBe(Block.Leaves)
})

test('new worlds grow distinct tall trees near spawn while version 2 retains its original trees', () => {
  const modern = new Terrain('Kiesel')
  const old = new Terrain('Kiesel', 2)
  const east = modern.generate(0, 0)
  const northeast = modern.generate(0, -1)
  const west = modern.generate(-1, 0)
  const poplarBase = modern.surface(7, 1)
  const spruceBase = modern.surface(9, -5)
  expect(east[columnIndex(7, poplarBase + 9, 1)]).toBe(Block.Log)
  expect(east[columnIndex(9, poplarBase + 9, 1)]).toBe(Block.Air)
  expect(northeast[columnIndex(9, spruceBase + 8, localOf(-5))]).toBe(Block.Log)
  expect(northeast[columnIndex(6, spruceBase + 4, localOf(-5))]).toBe(Block.Leaves)
  expect(west[columnIndex(localOf(-10), modern.surface(-7, 3) + 4, 3)]).toBe(Block.Leaves)
  expect(old.generate(0, 0)[columnIndex(7, poplarBase + 9, 1)]).toBe(Block.Air)
})

test.each(['Morgenbucht', 'Kiesel', 'Ebenwald'])('a rocky crest and sandy shore are present for seed %s', seed => {
  const terrain = new Terrain(seed)
  function surfaceBlock(x: number, z: number) {
    return terrain.generate(chunkOf(x), chunkOf(z))[columnIndex(localOf(x), terrain.surface(x, z), localOf(z))]
  }
  expect(surfaceBlock(-44, -42)).toBe(Block.Stone)
  expect(surfaceBlock(17, -36)).toBe(Block.Sand)
})
