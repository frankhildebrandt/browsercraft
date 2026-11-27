import { expect, test } from 'vitest'
import { arrangeFamilies, recipeFamilies, recipeFamily } from '../src/game/recipe-families'
import { recipes } from '../src/items/recipes'
import { doorKinds } from '../src/blocks/definitions/doors/catalog'
import { Block, Item } from '../src/world/block-ids'
import { otherWoods } from '../src/world/wood-species'

const familyOf = (id: number) => recipeFamilies(recipes).find(family => family.some(index => recipes[index]!.result.id === id))!

test('every wood species of a recipe belongs to the family of its oak original', () => {
  const boards = familyOf(Block.Boards).map(index => recipes[index]!.result.id)
  expect(boards).toContain(Block.Boards)
  for (const wood of otherWoods) expect(boards).toContain(wood.boards)
  expect(new Set(boards).size).toBe(otherWoods.length + 1)
})

test('doors of all timbers share one family, headed by the first door kind', () => {
  const doors = familyOf(doorKinds[0]!.id).map(index => recipes[index]!.result.id)
  expect(new Set(doors)).toEqual(new Set(doorKinds.map(kind => kind.id)))
  expect(recipeFamily(recipes.find(recipe => recipe.result.id === doorKinds.at(-1)!.id)!)).toBe(doorKinds[0]!.id)
})

test('alternative recipes of one result form one family, unrelated results stay apart', () => {
  expect(familyOf(Item.Glass).length).toBeGreaterThan(1)
  expect(familyOf(Block.Tnt)).toHaveLength(1)
  const indices = recipeFamilies(recipes).flat()
  expect([...indices].sort((a, b) => a - b)).toEqual(recipes.map((_, index) => index))
})

test('craftable families come first and show their first craftable variant on top', () => {
  const families = [[0, 1, 2], [3], [4, 5], [6]]
  const craftable = new Set([2, 5, 6])
  const choices = arrangeFamilies(families, index => craftable.has(index))
  expect(choices.map(choice => choice.primary)).toEqual([2, 5, 6, 3])
  expect(choices[0]).toEqual({ primary: 2, variants: [0, 1], craftable: true })
  expect(choices[3]).toEqual({ primary: 3, variants: [], craftable: false })
})
