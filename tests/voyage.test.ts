import { expect, test } from 'vitest'
import { Voyage } from '../src/game/voyage'
import type { Vec3 } from '../src/world/grid'
import type { ChartPoint } from '../src/world/sea-chart'

const FRAME = 1 / 60
const SOURCE: Vec3 = [.5, 30.03, 126.8]
const LANDING: Vec3 = [10.5, 30.03, 150.8]

const destination = (position: ChartPoint) => ({ code: 'ziel', name: 'Ziel', location: { cell: [0, 0] as [number, number], position } })

/** Sail a whole crossing at 60 Hz and record the boat speed in its own travel frame for each phase. */
function sail(position: ChartPoint, loadSeconds = 2) {
  const voyage = new Voyage(destination(position), 300, SOURCE)
  const speeds: { phase: Voyage['phase']; speed: number }[] = []
  let previous: { phase: Voyage['phase']; z: number } | undefined
  let seaStart: number | undefined
  for (let frame = 0; frame < 60 * 200; frame++) {
    if (voyage.phase === 'sea') seaStart ??= voyage.seconds
    if (seaStart !== undefined && voyage.seconds - seaStart > loadSeconds) voyage.accepted = true
    const next = voyage.advance(FRAME, voyage.accepted, LANDING, 256, () => [0, 60, 100])
    const z = voyage.frame().boat.position[2]
    if (previous?.phase === voyage.phase) speeds.push({ phase: voyage.phase, speed: (z - previous.z) / FRAME })
    previous = { phase: voyage.phase, z }
    if (next === 'landed') break
  }
  return { voyage, speeds }
}

function phaseSpeeds(speeds: ReturnType<typeof sail>['speeds'], phase: Voyage['phase']) {
  return speeds.filter(sample => sample.phase === phase).map(sample => sample.speed)
}

const monotonic = (values: number[], direction: 1 | -1) =>
  values.every((value, index) => index === 0 || (value - values[index - 1]) * direction > -1e-6)

test.each([
  ['short', [300, 0] as ChartPoint],
  ['medium', [480, 0] as ChartPoint],
  ['long', [660, 0] as ChartPoint],
])('the boat only speeds up when leaving and only slows down when landing on a %s crossing', (_, position) => {
  const { speeds } = sail(position)
  const departure = phaseSpeeds(speeds, 'departure'), sea = phaseSpeeds(speeds, 'sea'), arrival = phaseSpeeds(speeds, 'arrival')
  const cruise = sea[0]
  expect(monotonic(departure, 1)).toBe(true)
  expect(Math.max(...departure)).toBeLessThanOrEqual(cruise + 1e-6)
  expect(Math.max(...sea) - Math.min(...sea)).toBeLessThan(1e-6)
  expect(monotonic(arrival, -1)).toBe(true)
  expect(Math.max(...arrival)).toBeLessThanOrEqual(cruise + 1e-6)
  expect(Math.min(...arrival)).toBeGreaterThanOrEqual(0)
})

test('a crossing keeps its planned length when the boat cruises faster on a short route', () => {
  const { voyage } = sail([300, 0])
  expect(voyage.seconds).toBeGreaterThan(voyage.duration - 1)
  expect(voyage.seconds).toBeLessThan(voyage.duration + 3)
})

test('the progress bar fills steadily and ends full at the pier', () => {
  const voyage = new Voyage(destination([300, 0]), 300, SOURCE)
  voyage.accepted = true
  let last = 0
  for (let frame = 0; frame < 60 * 60; frame++) {
    const next = voyage.advance(FRAME, true, LANDING, 256, () => [0, 60, 100])
    const { progress } = voyage.frame()
    expect(progress).toBeGreaterThanOrEqual(last - 1e-9)
    last = progress
    if (next === 'landed') break
  }
  expect(last).toBeCloseTo(1, 2)
})
