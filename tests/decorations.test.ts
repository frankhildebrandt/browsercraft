import { lightPosition } from '../src/render/local-lights'
import { expect, test } from 'vitest'
import { craftRecipe, recipes } from '../src/game/crafting'
import { Inventory } from '../src/game/inventory'
import { bodyClear } from '../src/game/player'
import { Block, catalog, itemInfo } from '../src/world/blocks'
import { decorativeBlocks, decorationById } from '../src/world/decorations'
import { AREA, SIZE, cellIndex, columnIndex } from '../src/world/grid'
import { meshColumn } from '../src/world/mesher'
import { World } from '../src/world/world'
import { decorativeTile, faceTile } from '../src/world/tiles'
import { packBlockDelta, unpackDelta, validPackedDelta } from '../src/world/voxel-delta'
import { decorationSurfaces } from '../src/render/materials/decorations'
import { paintAll } from '../src/render/materials/surface'

test('decorations have individual names, buildable IDs and recipes where ingredients are defined', () => {
  expect(decorativeBlocks.length).toBeGreaterThanOrEqual(58)
  expect(new Set(decorativeBlocks.map(spec => spec.name)).size).toBe(decorativeBlocks.length)
  expect(decorationById.size).toBe(decorativeBlocks.length)
  for (const spec of decorativeBlocks) {
    expect(catalog).toContain(spec.id)
    expect(itemInfo(spec.id)?.name).toBe(spec.name)
    const recipe = recipes.find(candidate => candidate.result.id === spec.id)
    if (!spec.ingredients) {
      expect(recipe).toBeUndefined()
      continue
    }
    expect(recipe?.station).toBe(spec.recipeStation)
    if (!recipe) throw new Error(`Missing recipe for ${spec.name}`)
    const inventory = new Inventory()
    for (const { id, count } of recipe.ingredients) expect(inventory.add(id, count)).toBe(true)
    expect(craftRecipe(inventory, recipe, 1, spec.recipeStation, 1)).toBe('')
    expect(inventory.count(spec.id)).toBe(recipe.result.count)
  }
})

test('the reef and beacon decorations expose their individual parts in the detailed mesh', () => {
  const cells = new Uint16Array(AREA * SIZE)
  cells[0] = Block.FanCoral
  cells[1] = Block.SeaBeacon
  const land = meshColumn(cells, [])[0].land!
  expect(land.indices.length).toBeGreaterThan(72)
  const heights = [...land.positions].filter((_, index) => index % 3 === 1)
  expect(heights.some(y => Math.abs(y - .53) < .001)).toBe(true)
  expect(heights.some(y => Math.abs(y - .91) < .001)).toBe(true)
  expect(bodyClear([.5, 0, .5], (x, y, z) => x === 0 && y === 0 && z === 0 ? Block.FanCoral : Block.Air)).toBe(true)
})

test('a submerged coral occupies the reef without an artificial cube of water faces', () => {
  const cells = new Uint16Array(AREA * SIZE)
  for (let y = 3; y <= 5; y++) for (let z = 3; z <= 5; z++) for (let x = 3; x <= 5; x++) {
    cells[columnIndex(x, y, z)] = Block.Water
  }
  const before = meshColumn(cells, [])[0].water!
  cells[columnIndex(4, 4, 4)] = Block.FanCoral
  const withCoral = meshColumn(cells, [])[0]
  expect(withCoral.land).toBeDefined()
  expect(withCoral.water?.positions).toEqual(before.positions)
})

test('decorative top and side tiles have their own atlas entries', () => {
  const surfaces = paintAll(decorationSurfaces())
  expect(new Set(decorativeBlocks.map(spec => decorativeTile(spec.id))).size).toBe(decorativeBlocks.length)
  for (const { id, top } of decorativeBlocks) {
    expect(surfaces[faceTile(id, 0)]).toBeDefined()
    if (top) {
      expect(surfaces[faceTile(id, 1)]).toBeDefined()
      expect(faceTile(id, 1)).not.toBe(faceTile(id, 0))
    }
  }
  const carpet = new Uint16Array(AREA * SIZE)
  carpet[0] = Block.RedCarpet
  const vertices = meshColumn(carpet, [])[0].land!.positions
  expect(Math.max(...vertices.filter((_, i) => i % 3 === 1))).toBeCloseTo(.036)
  expect(surfaces[faceTile(Block.CopperGrille, 0)].colors.some((channel, index) => index % 4 === 3 && !channel)).toBe(true)
})

test('carpets are walkable, planters collide and lanterns reload as light sources', () => {
  expect(bodyClear([.5, 0, .5], () => Block.RedCarpet)).toBe(true)
  expect(bodyClear([.5, 0, .5], (x, y, z) => x === 0 && y === 0 && z === 0 ? Block.ClayPlanter : Block.Air)).toBe(false)
  const cell: [number, number, number] = [-17, 301, 15]
  const index = cellIndex(...cell)
  const packed = packBlockDelta(index, Block.QuartzLantern)
  expect(validPackedDelta(packed)).toBe(true)
  expect(unpackDelta(packed)).toMatchObject({ index, id: Block.QuartzLantern })
  const world = new World('garden', 'Kiesel', [packed])
  world.acceptData(-2, 0, world.request(-2, 0).revision, world.terrain.generate(-2, 0))
  const lamp = [...world.loadedLightBlocks()].find(light => light.cell.join() === cell.join())
  expect(lamp?.kind).toBe('glow')
  expect(lamp && lightPosition(lamp)[1] - cell[1]).toBeCloseTo(.4)
})
