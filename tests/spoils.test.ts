import { expect, test } from 'vitest'
import { Spoils } from '../src/render/combat/spoils'
import type { Vec3 } from '../src/world/grid'

const spoils = (winner: () => Vec3 | undefined) => new Spoils({ spray: () => {} }, winner)
const pass = (coins: Spoils, seconds: number) => { for (let time = 0; time < seconds; time += .02) coins.update(.02) }

test('the coins of a won fight jump up, fly to the winner and are gone when they arrive', () => {
  const coins = spoils(() => [6, 1, 0])
  coins.spill([0, .5, 0], 6)
  pass(coins, .1)
  expect(coins.object.count).toBe(3)
  pass(coins, 1.5)
  expect(coins.object.count).toBe(0)
})

test('a rich boss throws up only so many coins, and none are left when the winner is gone', () => {
  let winner: Vec3 | undefined = [6, 1, 0]
  const coins = spoils(() => winner)
  for (let fight = 0; fight < 9; fight++) coins.spill([0, .5, 0], 170)
  pass(coins, .1)
  expect(coins.object.count).toBe(48)
  winner = undefined
  coins.update(.02)
  expect(coins.object.count).toBe(0)
})
