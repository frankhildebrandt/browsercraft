import { expect, test } from 'vitest'
import { readClientMessage } from '../src/multiplayer/protocol'

const read = (message: object) => readClientMessage(JSON.stringify(message))

test('a player chooses one of the four classes, never the wanderer or something unknown', () => {
  for (const name of ['guardian', 'tracker', 'weaver', 'keeper']) expect(read({ type: 'combat-class', class: name })).toEqual({ type: 'combat-class', class: name })
  for (const name of ['wanderer', 'wizard', '', 3, null, 'toString']) expect(read({ type: 'combat-class', class: name })).toBeNull()
  expect(read({ type: 'combat-class' })).toBeNull()
})

test('a target is a mob id or nothing, with an optional switch for the attack', () => {
  expect(read({ type: 'combat-target', mob: 17 })).toEqual({ type: 'combat-target', mob: 17 })
  expect(read({ type: 'combat-target', mob: 0xf00002, attack: true })).toMatchObject({ mob: 0xf00002, attack: true })
  expect(read({ type: 'combat-target', mob: null })).toEqual({ type: 'combat-target', mob: null })
  for (const change of [{ mob: -1 }, { mob: 1.5 }, { mob: 0x1000000 }, { mob: '7' }, {}, { mob: 3, attack: 'ja' }, { mob: 3, attack: 1 }]) {
    expect(read({ type: 'combat-target', ...change }), JSON.stringify(change)).toBeNull()
  }
})

test('an ability is used by its button, optionally on a named mob or a friendly player', () => {
  expect(read({ type: 'combat-use', slot: 0 })).toEqual({ type: 'combat-use', slot: 0 })
  expect(read({ type: 'combat-use', slot: 5, mob: 12 })).toEqual({ type: 'combat-use', slot: 5, mob: 12 })
  expect(read({ type: 'combat-use', slot: 1, ally: 'p-4f_a' })).toEqual({ type: 'combat-use', slot: 1, ally: 'p-4f_a' })
  for (const change of [{ slot: 6 }, { slot: -1 }, { slot: 1.5 }, { slot: '1' }, { slot: 1, mob: -3 }, { slot: 1, ally: '' },
    { slot: 1, ally: 'a b' }, { slot: 1, ally: 'x'.repeat(65) }, { slot: 1, ally: 7 }]) {
    expect(read({ type: 'combat-use', ...change }), JSON.stringify(change)).toBeNull()
  }
})
