import { expect, test } from 'vitest'
import { munchSamples } from '../src/game/sound/munch'

test('the munch is a short crunchy noise burst that starts and ends in silence', () => {
  const rate = 48_000
  const samples = munchSamples(rate, 1)
  expect(samples.length / rate).toBeGreaterThan(.08)
  expect(samples.length / rate).toBeLessThan(.25)
  const peak = samples.reduce((max, value) => Math.max(max, Math.abs(value)), 0)
  expect(peak).toBeGreaterThan(.15)
  expect(peak).toBeLessThanOrEqual(.8)
  expect(Math.abs(samples[0])).toBeLessThan(.02)
  expect(Math.abs(samples.at(-1)!)).toBeLessThan(.001)
})

test('munch variants differ but each variant is reproducible', () => {
  const rate = 24_000
  expect(munchSamples(rate, 2)).toEqual(munchSamples(rate, 2))
  expect(munchSamples(rate, 2)).not.toEqual(munchSamples(rate, 3))
})
