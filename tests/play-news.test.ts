import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { PlayNews } from '../src/ui/play-news'

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('window', { setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function told() {
  const heard: string[] = [], news = new PlayNews()
  return { heard, news, tell: (text: string) => news.tell(() => heard.push(text)) }
}

test('news is told at once during play, and after a menu one piece at a time', () => {
  const { heard, news, tell } = told()
  tell('boss')
  expect(heard).toEqual(['boss'])
  news.hold(true)
  tell('level')
  tell('quest')
  expect(heard).toEqual(['boss'])
  news.hold(false)
  expect(heard).toEqual(['boss', 'level'])
  // A boss does not wait for its turn.
  tell('boss')
  vi.advanceTimersByTime(5_000)
  expect(heard).toEqual(['boss', 'level', 'boss', 'quest'])
})

test('another menu interrupts the row, and leaving the island forgets it', () => {
  const { heard, news, tell } = told()
  news.hold(true)
  for (const text of ['one', 'two', 'three']) tell(text)
  news.hold(false)
  news.hold(true)
  vi.advanceTimersByTime(20_000)
  expect(heard).toEqual(['one'])
  news.hold(false)
  expect(heard).toEqual(['one', 'two'])
  news.clear()
  vi.advanceTimersByTime(20_000)
  expect(heard).toEqual(['one', 'two'])
})
