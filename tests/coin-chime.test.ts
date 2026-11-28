import { expect, test } from 'vitest'
import { coinChimeSamples } from '../src/game/sound/coin-chime'

test('the coin chime is a short, soft double ring that starts and ends in silence', () => {
  const rate = 48_000
  const samples = coinChimeSamples(rate)
  expect(samples.length / rate).toBeGreaterThan(.3)
  expect(samples.length / rate).toBeLessThan(.7)
  const peak = samples.reduce((max, value) => Math.max(max, Math.abs(value)), 0)
  expect(peak).toBeGreaterThan(.2)
  expect(peak).toBeLessThanOrEqual(.8)
  expect(Math.abs(samples[0])).toBeLessThan(.01)
  expect(Math.abs(samples.at(-1)!)).toBeLessThan(.001)
  const loudness = (from: number, to: number) => samples.subarray(from * rate, to * rate).reduce((sum, value) => sum + value * value, 0)
  expect(loudness(.08, .1)).toBeGreaterThan(loudness(.05, .07))
})
