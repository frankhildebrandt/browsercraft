import { expect, test } from 'vitest'
import { Inventory } from '../src/game/inventory'
import { QuestJournal } from '../src/game/quests/quest-log'
import { handOver, questState, questView } from '../src/game/quests/quest-progress'
import type { QuestDefinition } from '../src/game/quests/quest-types'
import { Block } from '../src/world/block-ids'

const quest: QuestDefinition = {
  id: 'q2', giver: 2, title: 'Licht für den Stollen', offer: 'Bring mir Fackeln.', reminder: 'Noch nicht?', thanks: 'Danke!',
  objectives: [{ kind: 'deliver', item: Block.Torch, count: 8 }, { kind: 'visit', place: 'Stollen', at: [0, 30, 0], radius: 6 }],
  reward: { taler: 20, items: [{ id: Block.Coal, count: 3 }] },
}

test('a quest is offered, under way until its goods and places are done, then ready and finally done', () => {
  const log = new QuestJournal().island('A234567', 0)
  const backpack = new Inventory()
  expect(questState(quest, log.record('q2'), backpack)).toBe('available')
  log.accept('q2')
  backpack.add(Block.Torch, 8)
  expect(questState(quest, log.record('q2'), backpack)).toBe('active')
  log.mark('q2', 1)
  expect(questState(quest, log.record('q2'), backpack)).toBe('ready')
  backpack.remove(Block.Torch, 1)
  expect(questState(quest, log.record('q2'), backpack)).toBe('active')
  log.complete('q2')
  expect(questState(quest, log.record('q2'), backpack)).toBe('done')
})

test('the view counts the goods in the backpack and says what fits the state', () => {
  const log = new QuestJournal().island('A234567', 0)
  const backpack = new Inventory()
  backpack.add(Block.Torch, 3)
  expect(questView(quest, 'Ole', undefined, backpack)).toMatchObject({ state: 'available', text: 'Bring mir Fackeln.', giverName: 'Ole' })
  log.accept('q2')
  const view = questView(quest, 'Ole', log.record('q2'), backpack)
  expect(view).toMatchObject({ state: 'active', text: 'Noch nicht?' })
  expect(view.objectives).toEqual([
    { label: expect.stringContaining('8 × '), current: 3, required: 8, item: Block.Torch },
    { label: 'Besuche Stollen', current: 0, required: 1 },
  ])
  // Once handed in, the goods are gone, but the quest still shows as fulfilled.
  log.complete('q2')
  expect(questView(quest, 'Ole', log.record('q2'), new Inventory()).objectives.map(({ current }) => current)).toEqual([8, 1])
})

test('handing over takes the goods and gives the reward items, all or nothing', () => {
  const backpack = new Inventory()
  expect(handOver(quest, backpack)).toMatch(/fehlt/)
  backpack.add(Block.Torch, 10)
  expect(handOver(quest, backpack)).toBeUndefined()
  expect(backpack.count(Block.Torch)).toBe(2)
  expect(backpack.count(Block.Coal)).toBe(3)
  const full = new Inventory([], 1)
  full.add(Block.Torch, 8)
  expect(handOver({ ...quest, reward: { taler: 1, items: [{ id: Block.Coal, count: 1 }, { id: Block.Stone, count: 1 }] } }, full)).toMatch(/Platz/)
  expect(full.count(Block.Torch)).toBe(8)
})
