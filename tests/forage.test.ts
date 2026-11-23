import { expect, test } from 'vitest'
import { makeSurfaces } from '../src/render/materials'
import { biomes } from '../src/world/biomes'
import type { IslandBiome } from '../src/world/biomes'
import { Block, blocks, isCreativeMaterial, itemInfo } from '../src/world/blocks'
import { foods, foodForBiome } from '../src/world/foods'
import { cellIndex } from '../src/world/grid'
import { meshColumn } from '../src/world/mesher'
import { Terrain } from '../src/world/terrain'
import { ATLAS_TILES, forageTile } from '../src/world/tiles'
import { packBlockDelta, unpackDelta, validPackedDelta } from '../src/world/voxel-delta'
import { FALLING_WATER } from '../src/world/water-level'

const biomesToCheck = [...Object.keys(biomes), 'temperate'] as IslandBiome[]

test.each(biomesToCheck)('the %s biome grows obtainable food near its spawn', biome => {
  const seed = `${biome}:Lotsenholm`
  const terrain = new Terrain(seed)
  const food = foodForBiome.get(terrain.biome)!
  expect(food.biome).toBe(biome)
  const nearby = [[-1, -1], [0, -1], [-1, 0], [0, 0]].map(([x, z]) => terrain.generate(x, z))
  expect(nearby.some(column => column.includes(food.block))).toBe(true)
  expect(foods.filter(other => other !== food && nearby.some(column => column.includes(other.block)))).toEqual([])
  expect(blocks[food.block]).toMatchObject({ solid: false, target: true, tier: 0, drop: food.item })
  expect(itemInfo(food.item)).toMatchObject({ name: food.name })
  expect(itemInfo(food.item)?.block).toBeUndefined()
  expect(isCreativeMaterial(food.block)).toBe(false)
})

test('food and forage IDs survive restoration and use their own crossed sprites and tiles', () => {
  const surfaces = makeSurfaces()
  const index = cellIndex(0, 38, 0)
  const tiles = new Set()
  for (const food of foods) {
    expect(food.block).not.toBe(FALLING_WATER)
    const word = packBlockDelta(index, food.block)
    expect(validPackedDelta(word)).toBe(true)
    expect(unpackDelta(word)).toEqual({ index, id: food.block, kind: 'block' })
    const tile = forageTile(food.block)
    expect(tile).toBeLessThan(ATLAS_TILES ** 2)
    tiles.add(tile)
    const pixels = surfaces[tile].colors
    expect(pixels.some((value, i) => i % 4 === 3 && value === 0)).toBe(true)
    expect(pixels.some((value, i) => i % 4 === 3 && value === 255)).toBe(true)
  }
  expect(tiles.size).toBe(foods.length)
  const data = Uint16Array.of(foods[0].block)
  const land = meshColumn(data, [])[0].land!
  expect(land.indices.length).toBe(24)
  expect(land.positions.every(value => value < 1)).toBe(true)
  expect(blocks[Block.Air].target).toBe(false)
})
