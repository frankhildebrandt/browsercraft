import { expect, test } from 'vitest'
import type { Session } from '../src/game/session'
import type { ElementCache } from '../src/ui/element-cache'
import { SatiationMeter } from '../src/ui/satiation-meter'

test('the meter appears when food runs low and for a moment after a meal', () => {
  const node = { hidden: false, value: 0, classList: { toggle() {} } }
  const dom = { get: () => node, text() {} } as unknown as ElementCache
  const meter = new SatiationMeter()
  const shown = (value: number, now: number, creative = false) => {
    meter.render(dom, { creative, character: { satiation: { value } } } as unknown as Session, now)
    return !node.hidden
  }
  expect(shown(100, 0)).toBe(false)
  expect(shown(60, 1)).toBe(false)
  expect(shown(59, 2)).toBe(true)
  expect(shown(90, 3)).toBe(true)
  expect(shown(90, 7)).toBe(true)
  expect(shown(90, 9)).toBe(false)
  expect(shown(20, 10, true)).toBe(false)
})
