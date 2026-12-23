import { expect, test } from 'vitest'
import { questGains } from '../src/game/quests/quest-gains'
import { questPrey } from '../src/game/quests/quest-prey'
import type { QuestView } from '../src/game/quests/quest-types'

const hunt = (wolves: number, wood = 0, id = 'q1'): QuestView => ({ id, giver: 1, giverName: 'Emil', title: 'Unruhe am Rand', text: '', state: 'active',
  objectives: [{ label: 'Besiege Dämmerwölfe', current: wolves, required: 5, mob: 'dusk-wolf' }, { label: 'Bringe Holz', current: wood, required: 8 }],
  reward: { taler: 5, items: [] } })

test('only what moved forward in a known quest is told', () => {
  expect(questGains([hunt(1)], [hunt(2)])).toEqual(['Besiege Dämmerwölfe: 2/5'])
  expect(questGains([hunt(1, 3)], [hunt(2, 4)])).toEqual(['Besiege Dämmerwölfe: 2/5', 'Bringe Holz: 4/8'])
  expect(questGains([hunt(2, 5)], [hunt(2, 3)])).toEqual([])
  // A quest that was just accepted or handed in has nothing to tell.
  expect(questGains([], [hunt(2)])).toEqual([])
  expect(questGains([hunt(2)], [])).toEqual([])
})

test('mobs are prey for as long as a quest still counts them', () => {
  expect([...questPrey([hunt(1), hunt(4, 0, 'q2')])]).toEqual(['dusk-wolf'])
  expect(questPrey([hunt(5)]).size).toBe(0)
})
