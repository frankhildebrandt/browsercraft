import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { achievements } from '../src/game/achievements/catalog'
import type { Achievement } from '../src/game/achievements/catalog'
import { AchievementBook } from '../src/ui/achievement-view'

vi.mock('../src/ui/achievement-celebration', () => ({ celebration: ({ id }: Achievement) => id }))

const popup = { hidden: true, shown: '', replaceChildren(id = '') { this.shown = id } }
const [first, second] = achievements

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('window', { setTimeout, clearTimeout })
  vi.stubGlobal('document', { getElementById: (id: string) => id === 'achievement-announcement' ? popup : { addEventListener() {} } })
})
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

test('a fight holds the announcements back, and the one it cut short starts over afterwards', () => {
  const view = new AchievementBook(() => {})
  view.announce([{ id: first.id, at: 1 }, { id: second.id, at: 1 }])
  expect(popup).toMatchObject({ hidden: false, shown: first.id })
  view.hold(true)
  expect(popup.hidden).toBe(true)
  vi.advanceTimersByTime(20_000)
  expect(popup.hidden).toBe(true)
  view.hold(false)
  expect(popup).toMatchObject({ hidden: false, shown: first.id })
  vi.advanceTimersByTime(4_800)
  expect(popup.shown).toBe(second.id)
  vi.advanceTimersByTime(4_800)
  expect(popup.hidden).toBe(true)
  // What is won during a fight waits for its end as well.
  view.hold(true)
  view.announce([{ id: first.id, at: 2 }])
  expect(popup.hidden).toBe(true)
  view.hold(false)
  expect(popup.shown).toBe(first.id)
})
