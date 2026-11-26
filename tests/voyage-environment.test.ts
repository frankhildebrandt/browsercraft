import { expect, test } from 'vitest'
import { voyageEnvironment } from '../src/game/voyage-environment'
import type { VoyageClock } from '../src/game/voyage-environment'
import type { IslandMoment } from '../src/game/island-clock'
import { IslandWeather } from '../src/world/weather'

const FRAME = 1 / 60
const source: IslandMoment = { time: 100, weatherTime: 1_000, windTravel: [40, -12] }
const rain = (() => {
  const climate = new IslandWeather('Morgenbucht', 'temperate')
  climate.setOverride('monsoonStorm')
  return climate.sample(700)
})()
const departureWeather = (() => {
  const climate = new IslandWeather('Morgenbucht', 'temperate')
  climate.setOverride('clear')
  return climate.sample(1_000)
})()

/** The destination island keeps its own, unrelated clock while the boat is still at sea. */
const destination = (seconds: number): IslandMoment => ({ time: 300, weatherTime: 52_000 + seconds, windTravel: [9_000 + seconds, 4_000] })

function step(seconds: number, phase: VoyageClock['phase'], arrivalProgress: number) {
  return voyageEnvironment({ departureEnvironment: source, departureWeather, seconds, phase }, arrivalProgress,
    destination(seconds), () => rain)
}

test('effect clocks keep real time at sea and switch once to the destination inside the mist bank', () => {
  const frames = [
    ...Array.from({ length: 300 }, (_, index) => step(index * FRAME, index < 120 ? 'departure' : 'sea', 0)),
    ...Array.from({ length: 300 }, (_, index) => step((300 + index) * FRAME, 'arrival', index / 299)),
  ]
  const jumps = frames.slice(1).map((frame, index) => frame.environment.weatherTime - frames[index].environment.weatherTime)
  const drifts = frames.slice(1).map((frame, index) =>
    Math.hypot(...frame.environment.windTravel.map((value, axis) => value - frames[index].environment.windTravel[axis])))
  const switchFrame = 299
  jumps.forEach((jump, index) => {
    if (index !== switchFrame) expect(jump).toBeCloseTo(FRAME, 6)
  })
  drifts.forEach((drift, index) => {
    if (index !== switchFrame) expect(drift).toBeLessThan(.1)
  })
  expect(frames[300].environment.weatherTime).toBe(destination(300 * FRAME).weatherTime)
})

test('weather and daylight ease from the departure to the destination over the approach', () => {
  const start = step(20, 'arrival', 0), halfway = step(24, 'arrival', .5), end = step(28, 'arrival', 1)
  expect(start.weather.rain).toBeCloseTo(departureWeather.rain)
  expect(halfway.weather.rain).toBeGreaterThan(start.weather.rain)
  expect(halfway.weather.rain).toBeLessThan(end.weather.rain)
  expect(end.weather.rain).toBeCloseTo(rain.rain)
  expect(end.environment.time).toBeCloseTo(destination(28).time)
})

test('the departure weather holds unchanged across the open sea', () => {
  expect(step(15, 'sea', 0).weather).toBe(departureWeather)
})
