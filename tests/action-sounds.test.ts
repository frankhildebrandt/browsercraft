import { expect, test } from 'vitest'
import { ACTION_SOUNDS, actionSamples } from '../src/game/sound/action-sounds'

test.each(ACTION_SOUNDS)('the %s sound starts at once, stays in range, ends in silence and never changes', kind => {
  const samples = actionSamples(kind, 48_000)
  const peak = samples.reduce((max, value) => Math.max(max, Math.abs(value)), 0)
  expect(samples.every(Number.isFinite)).toBe(true)
  expect(peak).toBeGreaterThan(.3)
  expect(peak).toBeLessThanOrEqual(.61)
  expect(samples.subarray(0, 480).some(value => Math.abs(value) > .02)).toBe(true)
  expect(Math.abs(samples.at(-1)!)).toBeLessThan(.001)
  expect(actionSamples(kind, 48_000)).toEqual(samples)
  expect(actionSamples(kind, 44_100).length / 44_100).toBeCloseTo(samples.length / 48_000, 3)
})
