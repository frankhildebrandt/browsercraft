import { expect, test } from 'vitest'
import { ChestStorage, chestInventory, validChests } from '../src/game/chest-storage'
import { craftRecipe, recipes } from '../src/game/crafting'
import { Inventory } from '../src/game/inventory'
import { architectureBlocks } from '../src/world/architecture-blocks'
import { Block, blocks } from '../src/world/blocks'
import { doorKinds } from '../src/world/construction'
import { cellIndex } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import { faceTile } from '../src/world/tiles'
import { packBlockDelta, validPackedDelta } from '../src/world/voxel-delta'
import { woods, woodVariant } from '../src/world/wood-species'

test('each species has uniquely textured boards and a complete set of wooden building shapes', () => {
  expect(new Set(woods.map(wood => faceTile(wood.boards, 0))).size).toBe(woods.length)
  for (const wood of woods) {
    const shapes = architectureBlocks.filter(block => block.wood && block.finish === wood.boards)
    expect(shapes.map(block => block.form).sort()).toEqual(['fence', 'gate', 'ladder', 'roof', 'slab', 'stairs', 'window'])
    for (const { id } of shapes) {
      expect(blocks[id].drop).toBe(id)
      const recipe = recipes.find(entry => entry.result.id === id)!
      expect(recipe.ingredients).toContainEqual(expect.objectContaining({ id: wood.boards }))
    }
  }
})

test('a birch door consumes only birch boards and cannot use a mixed stack', () => {
  const birch = woods[1]
  const ebony = woods[8]
  const door = doorKinds[birch.index].id
  const recipe = recipes.find(entry => entry.result.id === door)!
  expect(recipe.pattern).toEqual([
    [birch.boards, birch.boards],
    [birch.boards, birch.boards],
    [birch.boards, birch.boards],
  ])
  const bag = new Inventory()
  bag.add(birch.boards, 3)
  bag.add(ebony.boards, 4)
  const before = bag.snapshot()
  expect(craftRecipe(bag, recipe, 1, 'bench')).toBe('Zutaten fehlen.')
  expect(bag.snapshot()).toEqual(before)
  bag.add(birch.boards, 3)
  expect(craftRecipe(bag, recipe, 1, 'bench')).toBe('')
  expect(bag.count(ebony.boards)).toBe(4)
  expect(bag.count(door)).toBe(3)
})

test('a wooden chest retains the species of the materials stored in its saved inventory', () => {
  const chest = woodVariant(Block.Chest, woods[1])
  const cell: Vec3 = [-1, 78, 2]
  const delta = packBlockDelta(cellIndex(...cell), chest)
  const storage = new ChestStorage(() => chest)
  const bag = chestInventory()
  bag.add(woods[8].boards, 12)
  expect(validPackedDelta(delta)).toBe(true)
  expect(storage.write(cell, bag)).toBe(true)
  expect(validChests(storage.snapshot(), [delta])).toBe(true)
  const restored = new ChestStorage(() => chest, storage.snapshot())
  expect(restored.read(cell).count(woods[8].boards)).toBe(12)
})
