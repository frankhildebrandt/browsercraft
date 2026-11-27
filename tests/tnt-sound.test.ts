import { expect, test } from 'vitest'
import { blastSamples } from '../src/game/sound/blast-boom'
import { fuseSamples, FUSE_SOUND_SECONDS } from '../src/game/sound/fuse-hiss'

const rate = 24_000
const peak = (samples: Float32Array) => samples.reduce((max, value) => Math.max(max, Math.abs(value)), 0)
/** Mean absolute difference between neighbouring samples relative to the mean level: high for hiss, low for rumble. */
const brightness = (samples: Float32Array) => {
  let change = 0, level = 0
  for (let i = 1; i < samples.length; i++) {
    change += Math.abs(samples[i] - samples[i - 1])
    level += Math.abs(samples[i])
  }
  return change / level
}

test('the blast is a loud, dark boom of about two seconds that ends in silence', () => {
  const boom = blastSamples(rate)
  expect(boom.length / rate).toBeGreaterThan(1.5)
  expect(boom.length / rate).toBeLessThan(3)
  expect(peak(boom)).toBeGreaterThan(.6)
  expect(peak(boom)).toBeLessThanOrEqual(.9)
  expect(Math.abs(boom.at(-1)!)).toBeLessThan(.001)
  expect(blastSamples(rate)).toEqual(boom)
})

test('the fuse hisses brightly for the whole fuse and is quieter than the blast', () => {
  const hiss = fuseSamples(rate)
  expect(hiss.length / rate).toBeCloseTo(FUSE_SOUND_SECONDS, 1)
  expect(peak(hiss)).toBeLessThan(peak(blastSamples(rate)))
  expect(brightness(hiss)).toBeGreaterThan(brightness(blastSamples(rate)) * 3)
})
