import { expect, test } from 'vitest'
import { AllyWatch } from '../server/ally-watch'
import { allyHealth } from '../src/game/combat/ally-wire'
import type { AllyCard } from '../src/game/combat/ally-wire'

const runa: AllyCard = ['runa', 'keeper', 4, 100, false], ben: AllyCard = ['ben', 'guardian', 5, 80, true]

test('every character hears how its companions are, and only when that changed', () => {
  const watch = new AllyWatch()
  // Someone alone on the island is told nothing.
  expect(watch.update('runa', [runa])).toBeUndefined()
  expect(watch.update('runa', [runa, ben])).toEqual([ben])
  expect(watch.update('ben', [runa, ben])).toEqual([runa])
  expect(watch.update('runa', [['runa', 'keeper', 4, 20, true], ben])).toBeUndefined()
  const hurt: AllyCard = ['ben', 'guardian', 5, 35, true]
  expect(watch.update('runa', [runa, hurt])).toEqual([hurt])
  // The last companion left.
  expect(watch.update('runa', [runa])).toEqual([])
  watch.forget('ben')
  expect(watch.update('ben', [runa, ben])).toEqual([runa])
})

test('a companion that still lives never shows an empty bar', () => {
  expect([0, .2, 34.6, 100].map(allyHealth)).toEqual([0, 1, 35, 100])
})
