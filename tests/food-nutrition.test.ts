import { expect, test } from 'vitest'
import { Item } from '../src/world/block-ids'
import { foodByItem, foods } from '../src/world/foods'

const byName = (name: string) => foods.find(food => food.name === name)!.nutrition

test('every food restores between 5 and 35 satiation', () => {
  expect(foods.length).toBeGreaterThan(50)
  for (const food of foods) {
    expect(Number.isInteger(food.nutrition), food.name).toBe(true)
    expect(food.nutrition, food.name).toBeGreaterThanOrEqual(5)
    expect(food.nutrition, food.name).toBeLessThanOrEqual(35)
  }
})

test('hearty grain and nuts fill more than fruit, and fruit more than berries or herbs', () => {
  expect(byName('Wildhirse')).toBeGreaterThan(byName('Haselnüsse'))
  expect(byName('Haselnüsse')).toBeGreaterThan(byName('Äpfel'))
  expect(byName('Äpfel')).toBeGreaterThan(byName('Brombeeren'))
  expect(byName('Steinpilz')).toBeGreaterThan(byName('Brombeeren'))
  expect(byName('Brombeeren')).toBeGreaterThan(byName('Waldmeister'))
})

test('roasted saltbeans are edible and restore more satiation than raw saltbeans', () => {
  expect(foodByItem.get(Item.RoastedSaltbeans)?.nutrition).toBe(34)
  expect(foodByItem.get(Item.RoastedSaltbeans)!.nutrition).toBeGreaterThan(foodByItem.get(Item.Saltbeans)!.nutrition)
})
