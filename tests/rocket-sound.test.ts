import { expect, test } from 'vitest'
import { engineSamples } from '../src/game/sound/rocket-engine'

test('the looping rocket engine has headroom, sustained power and a smooth join', () => {
  const rate = 24000
  const samples = engineSamples(rate)
  expect(samples.length).toBeGreaterThan(rate)
  expect(samples.reduce((peak, sample) => Math.max(peak, Math.abs(sample)), 0)).toBeCloseTo(.86)
  const mean = samples.reduce((sum, sample) => sum + Math.abs(sample), 0) / samples.length
  expect(mean).toBeGreaterThan(.09)
  expect(Math.abs(samples[0] - samples.at(-1)!)).toBeLessThan(mean)
})
