import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { Vec3 } from '../src/world/grid'
import { CombatText } from '../src/ui/combat-text'

interface FakeText { textContent: string; style: Record<string, string>; remove(): void }

const shown: FakeText[] = []
const layer = { append: (node: FakeText) => { shown.push(node) } } as unknown as HTMLElement
beforeEach(() => {
  shown.length = 0
  vi.stubGlobal('document', { createElement: (): FakeText => {
    const node: FakeText = { textContent: '', style: {}, remove: () => { shown.splice(shown.indexOf(node), 1) } }
    return node
  } })
})
afterEach(() => { vi.unstubAllGlobals() })

const place = ({ style }: FakeText) => [parseFloat(style.left), parseFloat(style.top)]
/** A camera that sees a block as ten percent of the screen, with the horizon in the middle. */
const project = ([x, y]: Vec3) => [50 + x * 10, 50 - y * 10] as const

test('what happens to the character at one moment lines up below each other', () => {
  const text = new CombatText(layer)
  for (const word of ['Risswunde', 'Risswunde', '+74 EP']) text.floatOnSelf(word, 'note')
  text.floatOnSelf('−9', 'taken')
  text.frame(.1, project)
  const [first, second, third, taken] = shown.map(place)
  expect(second[1] - first[1]).toBeGreaterThan(3)
  expect(third[1] - second[1]).toBeGreaterThan(3)
  expect(taken[1]).toBeCloseTo(first[1], 1)
  expect(taken[0]).toBeLessThan(first[0])
  // Once the column is empty, the next text starts at its top again.
  text.frame(1.3, project)
  text.floatOnSelf('Schild', 'note')
  text.frame(.1, project)
  expect(place(shown.at(-1)!)[1]).toBeCloseTo(first[1], 1)
})

test('numbers over a fighter stand apart, rise, and stay in view when its head is above it', () => {
  const text = new CombatText(layer)
  text.float('36', 'plain', [0, 1, 0])
  text.float('93', 'plain', [0, 1, 0])
  text.float('47', 'plain', [0, 9, 0])
  text.frame(.05, project)
  const [first, second, high] = shown.map(place)
  expect(Math.abs(first[0] - second[0])).toBeGreaterThan(3)
  expect(first[1]).toBeLessThan(40)
  expect(high[1]).toBeGreaterThan(18)
  text.frame(1, project)
  expect(place(shown[0])[1]).toBeLessThan(first[1])
  expect(place(shown[2])[1]).toBeGreaterThan(10)
  text.frame(1, project)
  expect(shown).toEqual([])
})
