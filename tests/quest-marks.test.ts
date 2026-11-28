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
  const first = player.marks(backpack)
  expect(player.marks(backpack)).toBe(first)
  backpack.add(Block.Torch, 8)
  const ready = player.marks(backpack)
  expect(ready).not.toBe(first)
  expect(ready.get(2)).toBe('ready')
})
