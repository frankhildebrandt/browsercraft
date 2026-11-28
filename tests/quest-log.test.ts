import { expect, test } from 'vitest'
import { QuestJournal } from '../src/game/quests/quest-log'

test('a quest is taken on once, its objectives are marked once and it ends done or given up', () => {
  const log = new QuestJournal().island('A234567')
  expect(log.accept('q3')).toBe(true)
  expect(log.accept('q3')).toBe(false)
  expect(log.mark('q3', 0)).toBe(true)
  expect(log.mark('q3', 0)).toBe(false)
  expect(log.active).toEqual(['q3'])
  expect(log.complete('q3')).toBe(true)
  expect(log.record('q3')).toEqual({ status: 'done', marks: [] })
  expect(log.mark('q3', 1)).toBe(false)
  expect(log.abandon('q3')).toBe(false)
  expect(log.accept('q3')).toBe(false)
  log.accept('q4')
  expect(log.abandon('q4')).toBe(true)
  expect(log.record('q4')).toBeUndefined()
  expect(log.accept('q4')).toBe(true)
})

test('every change raises the revision, and a journal reads back what it saved per island', () => {
  const journal = new QuestJournal()
  journal.island('A234567').accept('q0')
  journal.island('A234567').mark('q0', 0)
  journal.island('B234567').accept('q2')
  journal.island('C234567')
  expect(journal.revision).toBe(3)
  const restored = new QuestJournal(JSON.parse(JSON.stringify(journal.snapshot())))
  expect(restored.snapshot()).toEqual({ A234567: { q0: { status: 'active', marks: [0] } }, B234567: { q2: { status: 'active', marks: [] } } })
  expect(restored.revision).toBe(0)
})

test('broken saved quest logs are skipped entry by entry', () => {
  const journal = new QuestJournal({ A234567: { q1: { status: 'done', marks: [] }, q2: { status: 'lost', marks: [] }, x: { status: 'active', marks: [] },
    q3: { status: 'active', marks: [1, 1, -2, 'a', 99] } }, B234567: 'kaputt' })
  expect(journal.snapshot()).toEqual({ A234567: { q1: { status: 'done', marks: [] }, q3: { status: 'active', marks: [1] } } })
  expect(new QuestJournal('kaputt').snapshot()).toEqual({})
})
