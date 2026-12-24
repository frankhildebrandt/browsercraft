import { expect, test } from 'vitest'
import { clearWeather } from '../src/world/weather'
import type { WeatherFrame } from '../src/world/weather'
import { distantThunder, weatherMix } from '../src/game/weather-mix'
import type { AcousticSpace } from '../src/game/weather-audio'

const outside: AcousticSpace = { covered: false, deep: false, submerged: false, shore: 0, fire: 0 }
const sheltered: AcousticSpace = { ...outside, covered: true }
const frame = (weather: Partial<WeatherFrame>): WeatherFrame => ({ ...clearWeather, ...weather })
const loudest = (mix: ReturnType<typeof weatherMix>, clips: readonly (keyof typeof mix)[]) =>
  clips.reduce((best, clip) => mix[clip].level > mix[best].level ? clip : best)
const rainLayers = ['rain-light', 'rain', 'rain-heavy'] as const

test('each rain strength has its own recording, from drizzle to cloudburst', () => {
  expect(loudest(weatherMix(frame({ rain: .15 }), outside), rainLayers)).toBe('rain-light')
  expect(loudest(weatherMix(frame({ rain: .5 }), outside), rainLayers)).toBe('rain')
  expect(loudest(weatherMix(frame({ rain: 1 }), outside), rainLayers)).toBe('rain-heavy')
  expect(rainLayers.every(clip => weatherMix(frame({ rain: 0 }), outside)[clip].level === 0)).toBe(true)
})

test('rain layers crossfade without a gap or a jump as the rain grows', () => {
  let previous = 0
  for (let rain = .02; rain <= 1; rain += .02) {
    const mix = weatherMix(frame({ rain }), outside)
    const power = rainLayers.reduce((sum, clip) => sum + mix[clip].level ** 2, 0)
    expect(power).toBeGreaterThanOrEqual(previous * .9)
    expect(Math.sqrt(power) - Math.sqrt(previous)).toBeLessThan(.06)
    previous = power
  }
})

test('under a roof the rain drums on it instead of hissing in the open', () => {
  const open = weatherMix(frame({ rain: .7 }), outside)
  const roof = weatherMix(frame({ rain: .7 }), sheltered)
  expect(open['rain-roof'].level).toBe(0)
  expect(roof['rain-roof'].level).toBeGreaterThan(.2)
  expect(roof.rain.level).toBeLessThan(open.rain.level / 3)
  expect(roof.rain.cutoff).toBeLessThan(open.rain.cutoff)
})

test('hail rattles, petal storms rustle and glimmer rain chimes', () => {
  expect(weatherMix(frame({ hail: .8 }), outside).hail.level).toBeGreaterThan(.25)
  expect(weatherMix(frame({ petals: 1 }), outside).leaves.level).toBeGreaterThan(.25)
  expect(weatherMix(frame({ glimmer: 1 }), outside).chimes.level).toBeGreaterThan(.2)
  const calm = weatherMix(clearWeather, outside)
  expect([calm.hail, calm.leaves, calm.chimes].map(loop => loop.level)).toEqual([0, 0, 0])
})

test('nothing of the weather reaches a diver', () => {
  const mix = weatherMix(frame({ rain: 1, hail: 1, petals: 1, glimmer: 1 }), { ...outside, submerged: true })
  for (const clip of [...rainLayers, 'rain-roof', 'hail', 'leaves', 'chimes'] as const) expect(mix[clip].level).toBe(0)
})

test('thunder alternates between close cracks and distant rolls', () => {
  const kinds = new Set(Array.from({ length: 40 }, (_, strike) => distantThunder(strike)))
  expect(kinds).toEqual(new Set([true, false]))
  expect(distantThunder(7)).toBe(distantThunder(7))
})

test('the lunar landing has no wind or surf even next to a station built above the old water line', () => {
  const mix = weatherMix(frame({ wind: 0 }), { ...outside, shore: 1, vacuum: true })
  expect(mix.wind.level).toBe(0)
  expect(mix.surf.level).toBe(0)
})

test('rushing air drowns out a calm wind, even below a roof, but never under water', () => {
  const calm = frame({ wind: 0 })
  const falling = weatherMix(calm, { ...outside, rush: 1 }).wind
  expect(falling.level).toBeGreaterThan(weatherMix(calm, outside).wind.level * 5)
  expect(falling.cutoff).toBeGreaterThan(weatherMix(calm, outside).wind.cutoff)
  expect(weatherMix(calm, { ...sheltered, rush: 1 }).wind.level).toBe(falling.level)
  expect(weatherMix(calm, { ...outside, submerged: true, rush: 1 }).wind.level).toBe(0)
  expect(weatherMix(calm, { ...outside, vacuum: true, rush: 1 }).wind.level).toBe(0)
})

test('deep cover attenuates coastal waves and glimmer more than a roof', () => {
  const weather = frame({ glimmer: 1, wind: .5 })
  const roof = weatherMix(weather, { ...sheltered, shore: 1 })
  const cave = weatherMix(weather, { ...sheltered, deep: true, shore: 1 })
  expect(cave.chimes.level).toBeLessThan(roof.chimes.level)
  expect(cave.surf.level).toBeLessThan(roof.surf.level)
  expect(cave.cave.level).toBeGreaterThan(0)
})
