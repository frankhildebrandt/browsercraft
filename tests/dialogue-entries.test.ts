import { expect, test } from 'vitest'
import { dialogueEntries } from '../src/game/dialogue/dialogue-entries'
import type { EntryAction } from '../src/game/dialogue/dialogue-entries'
import type { QuestState, QuestView } from '../src/game/quests/quest-types'

const quest = (state: QuestState): QuestView => ({ id: 'q4', giver: 4, giverName: 'Ole', title: 'Licht', text: '…', state, objectives: [],
  reward: { taler: 5, items: [] } })

test('the talk page lists quests first, then the stall, small talk and the farewell, numbered in that order', () => {
  const entries = dialogueEntries({ kind: 'talk', npc: 4, text: 'Moin!', options: [
    { kind: 'quest', quest: 'q4', title: 'Licht', state: 'ready' }, { kind: 'trade' }, { kind: 'chat' },
  ] })
  expect(entries.map(entry => entry.mark)).toEqual(['quest-ready', 'trade', 'chat', 'bye'])
  expect(entries[0]).toMatchObject({ primary: true, label: 'Licht (abschließen)', action: { send: { type: 'quest', npc: 4, quest: 'q4', action: 'view' } } })
  expect(entries[1].action).toEqual({ send: { type: 'npc-ask', npc: 4, topic: 'trade' } })
  expect(entries.at(-1)?.action).toEqual({ close: true })
  expect(entries.filter(entry => entry.primary)).toHaveLength(1)
})

test('a quest page offers what fits the quest: accept, hand in, give up or move on', () => {
  const name = (action: EntryAction) => {
    if (!('send' in action)) return 'close'
    const { send } = action
    return send.type === 'quest' ? send.action : send.type === 'npc-ask' ? send.topic : send.type
  }
  const actions = (state: QuestState) => dialogueEntries({ kind: 'quest', npc: 4, quest: quest(state) })
    .map(({ action, primary }) => [name(action), primary ?? false])
  expect(actions('available')).toEqual([['accept', true], ['chat', false]])
  expect(actions('ready')).toEqual([['complete', true], ['chat', false]])
  expect(actions('active')).toEqual([['chat', true], ['abandon', false]])
  expect(actions('done')).toEqual([['chat', true], ['close', false]])
})
