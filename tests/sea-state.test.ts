import { expect, test } from 'vitest'
import { boatWaterMotion, seaState, swellVisibility } from '../src/render/sea-state'
import { IslandWeather } from '../src/world/weather'
import type { PatternId } from '../src/world/weather'

function conditions(pattern: PatternId, time = 37) {
  const climate = new IslandWeather('Morgenbucht', 'temperate')
  climate.setOverride(pattern)
  return seaState(climate.sample(time), time)
}

test('offshore seas progress from calm through wind to whitecaps in a storm', () => {
  const calm = conditions('clear'), wind = conditions('wind'), rain = conditions('drizzle'), storm = conditions('monsoonStorm')
  expect(calm.swell).toBeLessThan(rain.swell)
  expect(rain.swell).toBeLessThan(wind.swell)
  expect(wind.swell).toBeLessThan(storm.swell)
  expect(calm.foam).toBe(0)
  expect(rain.foam).toBe(0)
  expect(wind.foam).toBeGreaterThan(0)
  expect(storm.foam).toBeCloseTo(1)
  expect(storm.storm).toBeGreaterThan(rain.storm)
  expect(Math.hypot(...wind.direction)).toBeCloseTo(1)
})

test('the boat follows the same swell gradient across a rotated sea frame', () => {
  const sea = conditions('thunder')
  const near = boatWaterMotion(19, -8, sea)
  const far = boatWaterMotion(34, 15, sea)
  const frame = { offset: [53, 7] as const, blend: 1 }
  const rotated = boatWaterMotion(19, -8, sea, frame)
  expect(rotated).toEqual({ height: far.height, x: -far.x, z: -far.z })
  const halfway = boatWaterMotion(19, -8, sea, { ...frame, blend: .5 })
  expect(halfway.height).toBeCloseTo((near.height + far.height) / 2)
  const epsilon = .0001
  const dx = boatWaterMotion(19 + epsilon, -8, sea, frame).height - rotated.height
  expect(dx / epsilon).toBeCloseTo(rotated.x, 4)
})

test('heavy rain makes a rough sea before thunder and monsoon arrive', () => {
  const rain = conditions('rain')
  expect(rain.swell).toBeGreaterThan(.8)
  expect(rain.foam).toBeGreaterThan(.5)
  expect(rain.swell).toBeLessThan(conditions('monsoon').swell)
  const heights = Array.from({ length: 12 }, (_, i) => boatWaterMotion(12, 5, conditions('rain', 37 + i / 2)).height)
  expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(1)
})

test('displacement fades near the camera and before the simplified distant ocean', () => {
  expect(swellVisibility(1)).toBe(0)
  expect(swellVisibility(15)).toBe(1)
  expect(swellVisibility(41)).toBeCloseTo(.5)
  expect(swellVisibility(50)).toBe(0)
})
