import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { journalRevision, readAccountJournal, writeAccountJournal } from '../server/account-journal'
import { RoomStore } from '../server/room-store'

const earned = { 'global-walk-1': 1, 'global-walk-2': 2, 'global-crafted-3': 3 }

test('a journal saved before the currency existed pays its earned achievements once', () => {
  const journal = readAccountJournal({ totals: { walk: 2000 }, earned })
  expect(journal.wallet.balance).toBe(10 + 35 + 120)
  const saved = JSON.parse(writeAccountJournal(journal))
  expect(saved.wallet).toEqual({ taler: 165 })
  expect(saved.earned).toEqual(earned)
  expect(readAccountJournal(saved).wallet.balance).toBe(165)
})

test('a journal that already holds a wallet keeps its balance without a second back payment', () => {
  expect(readAccountJournal({ earned, wallet: { taler: 7 } }).wallet.balance).toBe(7)
  expect(readAccountJournal({ earned, wallet: 'kaputt' }).wallet.balance).toBe(0)
})

test('an account without any journal starts with an empty wallet', () => {
  const journal = readAccountJournal(undefined)
  expect(journal.wallet.balance).toBe(0)
  expect(journal.wallet.revision).toBe(0)
})

test('the room store migrates an old journal file once and keeps the wallet beside the achievements', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'wuerfelwild-taler-'))
  const account = 'b'.repeat(64)
  try {
    mkdirSync(join(directory, 'achievements'))
    writeFileSync(join(directory, 'achievements', `${account}.json`), JSON.stringify({ earned }))
    const store = new RoomStore(directory)
    await store.open()
    expect(store.wallet(account).balance).toBe(165)
    expect(store.achievementProgress(account).snapshot().earned).toEqual(earned)
    store.wallet(account).debit(65)
    store.checkpointAchievements()
    await store.flush()
    expect(JSON.parse(readFileSync(join(directory, 'achievements', `${account}.json`), 'utf8')).wallet).toEqual({ taler: 100 })

    const restarted = new RoomStore(directory)
    await restarted.open()
    expect(restarted.wallet(account).balance).toBe(100)
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
})

test('quest logs are saved with the journal, count towards its revision and older journals start without any', () => {
  const journal = readAccountJournal({ earned, wallet: { taler: 7 } })
  expect(journal.quests.snapshot()).toEqual({})
  const before = journalRevision(journal)
  journal.quests.island('A234567', 0).accept('q0')
  expect(journalRevision(journal)).toBe(before + 1)
  const saved = JSON.parse(writeAccountJournal(journal))
  expect(saved.quests).toEqual({ A234567: { revision: 0, quests: { q0: { status: 'active', marks: [] } } } })
  expect(readAccountJournal(saved).quests.island('A234567', 0).record('q0')).toEqual({ status: 'active', marks: [] })
})
