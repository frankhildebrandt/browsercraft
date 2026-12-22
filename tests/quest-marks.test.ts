import { expect, test } from 'vitest'
import { Inventory } from '../src/game/inventory'
import { PlayerQuests } from '../src/game/quests/player-quests'
import { questMarks } from '../src/game/quests/quest-marks'
import type { QuestView } from '../src/game/quests/quest-types'
import { Block } from '../src/world/block-ids'

const delivery = (giver: number, current: number): QuestView => ({ id: `q${giver}`, giver, giverName: 'Ole', title: 'Licht', text: '', state: 'active',
  objectives: [{ label: 'Bringe 8 × Fackel', current, required: 8, item: Block.Torch }], reward: { taler: 5, items: [] } })
const visit = (giver: number, reached: boolean): QuestView => ({ ...delivery(giver, 0),
  objectives: [{ label: 'Besuche Steinkreis', current: Number(reached), required: 1 }] })

test('givers show a new quest, quests under way turn ready once the backpack holds the goods', () => {
  const backpack = new Inventory()
  const quests = [delivery(2, 0), visit(3, true), visit(4, false)]
  expect([...questMarks([1, 5], quests, backpack)]).toEqual([[1, 'available'], [5, 'available'], [2, 'active'], [3, 'ready'], [4, 'active']])
  backpack.add(Block.Torch, 8)
  expect(questMarks([], quests, backpack).get(2)).toBe('ready')
})

test('a quest to hand in outranks a new one, and a new one outranks one under way', () => {
  const backpack = new Inventory()
  expect(questMarks([3, 4], [visit(3, true), visit(4, false)], backpack)).toEqual(new Map([[3, 'ready'], [4, 'available']]))
})

test('the marks keep their identity until something changes', () => {
  const backpack = new Inventory()
  const player = new PlayerQuests()
  player.update([delivery(2, 0)], [1])
  const first = player.display(backpack).marks
  expect(player.display(backpack).marks).toBe(first)
  backpack.add(Block.Torch, 8)
  const ready = player.display(backpack).marks
  expect(ready).not.toBe(first)
  expect(ready.get(2)).toBe('ready')
})

test('the tracker shares counts across deliveries and reuses unchanged views and marks', () => {
  let reads = 0, torches = 1
  const stock = { count() { reads++; return torches } }
  const player = new PlayerQuests()
  const small = delivery(1, 0)
  player.update([{ ...small, objectives: [{ ...small.objectives[0], required: 4 }] }, delivery(2, 0)], [])
  const initial = player.display(stock)
  expect(reads).toBe(1)
  expect(player.display(stock)).toBe(initial)
  torches = 2
  expect(player.display(stock).marks).toBe(initial.marks)
  torches = 6
  const partial = player.display(stock)
  expect(partial.quests.map(q => q.objectives[0].current)).toEqual([4, 6])
  expect([...partial.marks]).toEqual([[1, 'ready'], [2, 'active']])
  torches = 8
  const full = player.display(stock)
  torches++
  expect(player.display(stock)).toBe(full)
  torches = 0
  expect(player.display(stock).marks.get(1)).toBe('active')
  player.update([], [])
  expect(player.display(stock)).toEqual({ quests: [], marks: new Map() })
})

test('a new or finished quest is news, a paid one a reward, and giving up is neither', () => {
  const player = new PlayerQuests()
  const quest = delivery(2, 0)
  expect(player.advanced([quest])).toBe(true)
  player.update([quest], [])
  expect(player.advanced([quest])).toBe(false)
  expect(player.advanced([{ ...quest, state: 'ready' }])).toBe(true)
  expect(player.advanced([])).toBe(false)
  expect(player.rewarded(quest)).toBe(false)
  expect(player.rewarded({ ...quest, state: 'done' })).toBe(true)
  player.update([], [])
  expect(player.rewarded({ ...quest, state: 'done' })).toBe(false)
})
