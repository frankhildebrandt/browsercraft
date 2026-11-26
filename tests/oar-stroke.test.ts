import { expect, test } from 'vitest'
import { oarStroke, rowPhase } from '../src/render/oar-stroke'

const FRAME = 1 / 60
const SAMPLES = 2000
const strokeSeconds = 1 / rowPhase(1)

/** Sample one full stroke cycle with the angular velocities seen between neighbouring samples. */
function cycle(side = 1, strength = 1) {
  return Array.from({ length: SAMPLES + 1 }, (_, index) => {
    const phase = index / SAMPLES
    const stroke = oarStroke(side, phase % 1, strength)
    const next = oarStroke(side, (phase + 1 / SAMPLES) % 1, strength)
    const dt = strokeSeconds / SAMPLES
    return { phase, ...stroke, sweepRate: (next.sweep - stroke.sweep) / dt, liftRate: (next.lift - stroke.lift) / dt }
  })
}

test('the oars move in one continuous loop without snapping the blade into the water', () => {
  const samples = cycle()
  expect(Math.max(...samples.map(sample => Math.abs(sample.liftRate)))).toBeLessThan(5.5)
  expect(Math.max(...samples.map(sample => Math.abs(sample.sweepRate)))).toBeLessThan(5.5)
  // A frame never turns the blade by more than a few degrees.
  const perFrame = Math.max(...samples.map(sample => Math.hypot(sample.sweepRate, sample.liftRate))) * FRAME
  expect(perFrame).toBeLessThan(.1)
})

test('the blade stays down while it pulls toward the stern and stays up while it recovers', () => {
  for (const sample of cycle()) {
    if (Math.abs(sample.sweep) > .35) continue
    if (sample.sweepRate > 0) expect(sample.lift).toBeLessThan(-.5)
    else expect(sample.lift).toBeGreaterThan(0)
  }
})

test('the stroke keeps its reach and mirrors across both sides', () => {
  const samples = cycle()
  expect(Math.min(...samples.map(sample => sample.sweep))).toBeCloseTo(-.65, 2)
  expect(Math.max(...samples.map(sample => sample.sweep))).toBeCloseTo(.68, 2)
  const left = oarStroke(-1, .3, 1), right = oarStroke(1, .3, 1)
  expect(left.sweep).toBeCloseTo(-right.sweep)
  expect(left.lift).toBeCloseTo(-right.lift)
})

test('resting oars hold still', () => {
  expect(oarStroke(1, .2, 0)).toEqual(oarStroke(1, .7, 0))
})
