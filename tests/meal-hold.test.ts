import { expect, test } from 'vitest'
import { MEAL_SECONDS } from '../src/game/food/meal'
import { MealHold } from '../src/game/food/meal-hold'
import { hungerWarning } from '../src/game/food/satiation'

const frames = (hold: MealHold, seconds: number, held: boolean, edible = true, sated = false) => {
  const cues: string[] = []
  for (let elapsed = 0; elapsed < seconds - 1e-9; elapsed += 1 / 60) {
    const cue = hold.step(1 / 60, held, edible, sated)
    if (cue) cues.push(cue)
  }
  return cues
}

test('holding on food eats with a bite progress and munch cues, and releasing cancels it', () => {
  const hold = new MealHold()
  const cues = frames(hold, MEAL_SECONDS / 2, true)
  expect(hold.eating).toBe(true)
  expect(hold.progress).toBeCloseTo(.5, 1)
  expect(cues.filter(cue => cue === 'munch').length).toBeGreaterThanOrEqual(1)
  frames(hold, .1, false)
  expect(hold.eating).toBe(false)
  expect(hold.progress).toBe(0)
})

test('the bite progress starts over for the next item while the button stays held', () => {
  const hold = new MealHold()
  frames(hold, MEAL_SECONDS * 1.25, true)
  expect(hold.eating).toBe(true)
  expect(hold.progress).toBeCloseTo(.25, 1)
})

test('a sated player gets one hint per press and does not start eating', () => {
  const hold = new MealHold()
  expect(frames(hold, 1, true, true, true)).toEqual(['sated'])
  expect(hold.eating).toBe(false)
  frames(hold, .1, false)
  expect(frames(hold, .5, true, true, true)).toEqual(['sated'])
})

test('nothing happens without edible food in the hand', () => {
  const hold = new MealHold()
  expect(frames(hold, 2, true, false)).toEqual([])
  expect(hold.eating).toBe(false)
})

test('the hunger hint appears once when the stomach drops below the threshold', () => {
  expect(hungerWarning(30.5, 29.9)).toBe(true)
  expect(hungerWarning(29.9, 29.5)).toBe(false)
  expect(hungerWarning(20, 45)).toBe(false)
})
