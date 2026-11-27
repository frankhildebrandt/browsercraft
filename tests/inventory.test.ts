import { expect, test } from 'vitest'
import { INVENTORY_SIZE, Inventory, STACK_LIMIT } from '../src/game/inventory'
import { craftStatus, recipes } from '../src/game/crafting'
import { Block, Item } from '../src/world/blocks'

test('inventory merges up to the limit and swaps different items', () => {
  const inventory = new Inventory()
  expect(inventory.add(Block.Log, 54)).toBe(true)
  expect(inventory.move(0, 1)).toBe(true)
  expect(inventory.slots.slice(0, 2)).toEqual([{ id: Block.Log, count: 4 }, { id: Block.Log, count: 50 }])
  inventory.add(Block.Stone, 1)
  inventory.move(2, 1)
  expect(inventory.slots[1]?.id).toBe(Block.Stone)
  expect(inventory.slots[2]?.id).toBe(Block.Log)
})

test('crafting uses freed slots and fails atomically when the output has no room', () => {
  const inventory = new Inventory(Array.from({ length: INVENTORY_SIZE }, (_, index) =>
    index === 0 ? { id: Block.Log, count: 2 } : { id: Block.Stone, count: STACK_LIMIT }))
  const recipe = recipes[0]
  const before = inventory.snapshot()
  expect(craftStatus(inventory, recipe).maximum).toBe(2)
  expect(inventory.exchange(recipe.ingredients, recipe.result)).toBe(false)
  expect(inventory.snapshot()).toEqual(before)
  expect(inventory.exchange([{ id: Block.Log, count: 2 }], { id: Block.Boards, count: 6 })).toBe(true)
  expect(inventory.slots[0]).toEqual({ id: Block.Boards, count: 6 })
  const full = inventory.snapshot()
  expect(inventory.add(Block.Earth, 1)).toBe(false)
  expect(inventory.snapshot()).toEqual(full)
})

test('every recipe is obtainable from gathered materials and tools occupy their own slots', () => {
  const inventory = new Inventory()
  inventory.add(Block.Log, 5)
  function make(index: number, bench = false) {
    const recipe = recipes[index]
    expect(craftStatus(inventory, recipe, bench ? 'bench' : undefined).reason).toBe('')
    expect(inventory.exchange(recipe.ingredients, recipe.result)).toBe(true)
  }
  for (let index = 0; index < 5; index++) make(0)
  make(1)
  make(1)
  make(2)
  expect(craftStatus(inventory, recipes[3]).reason).toMatch(/Werkbank/)
  make(3, true)
  inventory.add(Block.Stone, 6)
  make(4, true)
  make(5, true)
  inventory.add(Item.Crystal, 1)
  make(6, true)
  inventory.add(Item.StonePick, 1)
  expect(inventory.slots.filter(stack => stack?.id === Item.StonePick)).toEqual([
    { id: Item.StonePick, count: 1 }, { id: Item.StonePick, count: 1 },
  ])
  expect(inventory.count(Block.Glow)).toBe(1)
})

test.each([
  ['shovel', Item.Shovel, 1],
  ['hoe', Item.Hoe, 2],
  ['axe', Item.Axe, 3],
] as const)('the %s can be crafted twice at a workbench and occupies separate slots', (_name, id, stone) => {
  const inventory = new Inventory()
  inventory.add(Block.Stone, stone * 2)
  inventory.add(Item.Rod, 4)
  const recipe = recipes.find(recipe => recipe.result.id === id)
  if (!recipe) throw new Error('Tool recipe is missing')
  expect(craftStatus(inventory, recipe).maximum).toBe(0)
  expect(craftStatus(inventory, recipe, 'bench').maximum).toBe(2)
  expect(inventory.exchange(recipe.ingredients, recipe.result)).toBe(true)
  expect(inventory.exchange(recipe.ingredients, recipe.result)).toBe(true)
  expect(inventory.slots.filter(stack => stack?.id === id)).toEqual([{ id, count: 1 }, { id, count: 1 }])
  expect(inventory.count(Block.Stone)).toBe(0)
  expect(inventory.count(Item.Rod)).toBe(0)
})

test('a campfire can be crafted by hand and its firestarter needs a workbench', () => {
  const inventory = new Inventory()
  inventory.add(Block.Log, 3)
  inventory.add(Block.Stone, 5)
  inventory.add(Item.Rod, 1)
  const campfire = recipes.find(recipe => recipe.result.id === Block.Campfire)!
  const firestarter = recipes.find(recipe => recipe.result.id === Item.Firestarter)!
  expect(craftStatus(inventory, campfire).maximum).toBe(1)
  expect(craftStatus(inventory, firestarter).maximum).toBe(0)
  expect(craftStatus(inventory, firestarter, 'bench').maximum).toBe(1)
  expect(inventory.exchange(campfire.ingredients, campfire.result)).toBe(true)
  expect(inventory.exchange(firestarter.ingredients, firestarter.result)).toBe(true)
  expect(inventory.count(Block.Campfire)).toBe(1)
  expect(inventory.count(Item.Firestarter)).toBe(1)
})

test('removing items takes them from every stack or leaves the inventory untouched', () => {
  const inventory = new Inventory()
  inventory.add(Block.Stone, 60)
  expect(inventory.remove(Block.Stone, 70)).toBe(false)
  expect(inventory.count(Block.Stone)).toBe(60)
  expect(inventory.remove(Block.Stone, 55)).toBe(true)
  expect(inventory.count(Block.Stone)).toBe(5)
  expect(inventory.slots.filter(Boolean)).toHaveLength(1)
})
