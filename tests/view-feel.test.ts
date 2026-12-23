import { expect, test } from 'vitest'
import { ViewFeel } from '../src/game/view-feel'

const run = (feel: ViewFeel, speed: number, seconds: number) => {
  for (let time = 0; time < seconds; time += 1 / 60) feel.advance(1 / 60, speed)
}

test('a sprint widens the view a little, a flight more, and walking not at all', () => {
  const feel = new ViewFeel()
  run(feel, 4.7, 2)
  expect(feel.zoom).toBe(1)
  run(feel, 7.5, 2)
  const sprint = feel.zoom
  expect(sprint).toBeLessThan(.97)
  run(feel, 20, 2)
  expect(feel.zoom).toBeLessThan(sprint)
  expect(feel.zoom).toBeGreaterThan(.9)
  run(feel, 0, 3)
  expect(feel.zoom).toBe(1)
})

test('only a hard landing dips the view, which rises again by itself', () => {
  const feel = new ViewFeel()
  feel.land(3)
  feel.advance(1 / 60, 0)
  expect(feel.dip).toBe(0)
  feel.land(24)
  feel.advance(.08, 0)
  expect(feel.dip).toBeCloseTo(.2, 2)
  feel.land(8)
  expect(feel.dip).toBeCloseTo(.2, 2)
  run(feel, 0, .5)
  expect(feel.dip).toBe(0)
})
