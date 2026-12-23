import { expect, test } from 'vitest'
import { COMBAT_SOUNDS, combatSamples } from '../src/game/sound/combat-sounds'

const rate = 48_000
const peakOf = (samples: Float32Array) => samples.reduce((max, value) => Math.max(max, Math.abs(value)), 0)
const energy = (samples: Float32Array, from: number, to: number) =>
  samples.subarray(Math.floor(from * rate), Math.floor(to * rate)).reduce((sum, value) => sum + value * value, 0)

test.each(COMBAT_SOUNDS)('the %s sound is short, starts at once and ends in silence', kind => {
  const samples = combatSamples(kind, rate)
  expect(samples.every(Number.isFinite)).toBe(true)
  const seconds = samples.length / rate
  expect(seconds).toBeGreaterThan(.15)
  expect(seconds).toBeLessThan(1.1)
  const peak = peakOf(samples)
  expect(peak).toBeGreaterThan(.3)
  expect(peak).toBeLessThanOrEqual(.71)
  expect(Math.abs(samples.at(-1)!)).toBeLessThan(.001)
  // Most of the sound lies in its first half: a hit is heard the moment it lands.
  expect(energy(samples, 0, seconds / 2)).toBeGreaterThan(energy(samples, seconds / 2, seconds))
  // The same sound every time, and the same at another sample rate.
  expect(combatSamples(kind, rate)).toEqual(samples)
  expect(combatSamples(kind, 44_100).length).toBe(Math.floor(44_100 * seconds))
})

test('the sounds of a fight are told apart by their brightness: the quake rumbles low, the spell rings high', () => {
  /** Energy of the change from sample to sample against the energy of the sound: high tones change fast. */
  const brightness = (kind: typeof COMBAT_SOUNDS[number]) => {
    const samples = combatSamples(kind, rate)
    let change = 0, level = 0
    for (let i = 1; i < samples.length; i++) {
      change += (samples[i] - samples[i - 1]) ** 2
      level += samples[i] ** 2
    }
    return change / level
  }
  expect(brightness('quake')).toBeLessThan(brightness('blow'))
  expect(brightness('hurt')).toBeLessThan(brightness('spell'))
  expect(brightness('blow')).toBeLessThan(brightness('shot'))
  expect(brightness('hurt')).toBeLessThan(brightness('mend'))
  expect(brightness('fall')).toBeLessThan(brightness('blow'))
  expect(brightness('fall')).toBeLessThan(brightness('whiff'))
})
