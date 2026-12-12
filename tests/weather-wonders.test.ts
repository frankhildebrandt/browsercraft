import { expect, test } from 'vitest'
import { DAY_LENGTH } from '../src/world/night-sky'
import { IslandWeather, WEATHER_BLEND, WEATHER_PHASE } from '../src/world/weather'
import type { WeatherFrame } from '../src/world/weather'
import { conditionKeys, patterns, wonderStrength } from '../src/world/weather-patterns'
import { biomes, type IslandBiome } from '../src/world/biomes'

const noon = DAY_LENGTH / 4
const midnight = DAY_LENGTH * .75
const morning = DAY_LENGTH * .06

/** Settled weather of many phases for one biome at a fixed time of day. */
function phases(biome: IslandBiome, count = 400, dayTime = noon) {
  const climate = new IslandWeather('Wetterwunder', biome)
  return Array.from({ length: count }, (_, phase) => climate.sample(phase * WEATHER_PHASE + WEATHER_BLEND, dayTime))
}

const labels = (frames: readonly WeatherFrame[]) => new Set(frames.map(frame => frame.label.split(' · ')[0]))

test('every automatic phase changes the conditions, including across a late join and a forecast', () => {
  for (const biome of ['temperate', ...Object.keys(biomes)] as IslandBiome[]) {
    const climate = new IslandWeather('Horizont', biome)
    const signature = (frame: WeatherFrame) => conditionKeys.map(key => frame[key]).join()
    let previous = signature(climate.sample(WEATHER_BLEND))
    for (let phase = 1; phase < 100; phase++) {
      const time = phase * WEATHER_PHASE + WEATHER_BLEND
      const next = signature(climate.forecast(time - WEATHER_PHASE, noon))
      expect(next, biome).not.toEqual(previous)
      expect(signature(climate.sample(time))).toEqual(next)
      if (phase === 99) expect(signature(new IslandWeather('Horizont', biome).sample(time))).toEqual(next)
      previous = next
    }
  }
})

test('regional weather can also be held manually without alternating', () => {
  for (const [biome, key] of [['birkenhain', 'petalShower'], ['perlenlagune', 'pearlMist'],
    ['frostfjord', 'frostMist'], ['vulkan', 'emberWind']] as const) {
    expect(labels(phases(biome))).toContain(patterns[key].label)
    expect(labels(phases('wueste'))).not.toContain(patterns[key].label)
    const climate = new IslandWeather('Horizont', biome)
    climate.setOverride(key)
    for (const time of [0, WEATHER_PHASE, 2 * WEATHER_PHASE]) {
      const frame = climate.sample(time, noon)
      for (const condition of conditionKeys) expect(frame[condition]).toBe(patterns[key][condition])
    }
  }
})

test('the new phenomena carry their own conditions', () => {
  expect(patterns.hail).toMatchObject({ hail: expect.any(Number) })
  expect(patterns.hail.hail).toBeGreaterThan(.6)
  expect(patterns.petalStorm.petals).toBe(1)
  expect(patterns.glimmerRain.glimmer).toBe(1)
  expect(patterns.diamondDust.sparkle).toBe(1)
  expect(patterns.heatLightning.sheet).toBeGreaterThan(.5)
  expect(patterns.cloudburst.rain).toBe(1)
  expect(patterns.clear).toMatchObject({ hail: 0, petals: 0, glimmer: 0, sparkle: 0, sheet: 0 })
})

test('strange weather stays in the biomes it belongs to', () => {
  expect(labels(phases('leuchtmoor'))).toContain(patterns.glimmerRain.label)
  expect(labels(phases('frostfjord'))).toContain(patterns.diamondDust.label)
  expect(labels(phases('alpen'))).toContain(patterns.hail.label)
  expect(labels(phases('birkenhain'))).toContain(patterns.petalStorm.label)
  expect(labels(phases('kupfercanyon'))).toContain(patterns.heatLightning.label)
  expect(labels(phases('suedsee'))).toContain(patterns.sunShower.label)
  expect(labels(phases('wueste'))).not.toContain(patterns.glimmerRain.label)
  expect(labels(phases('frostfjord'))).not.toContain(patterns.petalStorm.label)
})

test('new conditions blend continuously between phases like every other weather value', () => {
  const climate = new IslandWeather('Wetterwunder', 'alpen')
  for (let phase = 1; phase < 120; phase++) {
    const boundary = phase * WEATHER_PHASE
    const before = climate.sample(boundary - .01, noon)
    const after = climate.sample(boundary + WEATHER_BLEND, noon)
    const middle = climate.sample(boundary + WEATHER_BLEND / 2, noon)
    for (const key of ['hail', 'sparkle', 'petals', 'glimmer', 'sheet'] as const) {
      expect(middle[key]).toBeCloseTo((before[key] + after[key]) / 2, 8)
    }
  }
})

test('hail whitens and wets the ground while it falls', () => {
  const hail = phases('alpen').find(frame => frame.hail > .6)!
  expect(hail.snowCover).toBeGreaterThan(.2)
  expect(hail.wetness).toBeGreaterThan(.3)
})

test('sheet lightning flashes in silence, thunderstorms still rumble', () => {
  const climate = new IslandWeather('Wetterwunder', 'kupfercanyon')
  climate.setOverride('heatLightning')
  let flashes = 0, thunder = 0
  for (let time = 0; time < WEATHER_PHASE * 3; time += .05) {
    const frame = climate.sample(time, midnight)
    if (frame.flash > .05) flashes++
    if (frame.thunder !== undefined) thunder++
  }
  expect(flashes).toBeGreaterThan(0)
  expect(thunder).toBe(0)
})

test('a sun shower paints a rainbow by day but not at night or under a closed sky', () => {
  const climate = new IslandWeather('Wetterwunder', 'suedsee')
  climate.setOverride('sunShower')
  expect(climate.sample(WEATHER_PHASE * 2, morning).rainbow).toBeGreaterThan(.3)
  expect(climate.sample(WEATHER_PHASE * 2, midnight).rainbow).toBe(0)
  climate.setOverride('cloudburst')
  expect(climate.sample(WEATHER_PHASE * 2, morning).rainbow).toBe(0)
})

test('wonder strength follows the strongest rare phenomenon', () => {
  expect(wonderStrength(patterns.clear)).toBe(0)
  expect(wonderStrength(patterns.petalStorm)).toBe(1)
  expect(wonderStrength(patterns.hailStorm)).toBe(patterns.hailStorm.hail)
})
