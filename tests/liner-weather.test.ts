import { expect, test } from 'vitest'
import { LINER_ID } from '../src/world/liner-port'
import { HAZE_REACH, harbourHaze, underHarbourHaze } from '../src/world/liner-weather'
import { clearWeather, IslandWeather, WEATHER_PHASE } from '../src/world/weather'
import { patterns } from '../src/world/weather-patterns'

const berth = { design: { id: LINER_ID }, minX: 100, maxX: 180, minZ: -150, maxZ: 150 }
const mill = { ...berth, design: { id: 'windmuehle' } }

test('coal smoke hangs over ship and quay and thins out beyond them', () => {
  expect(harbourHaze([berth], [140, 40, 0])).toBe(1)
  expect(harbourHaze([berth], [100 - HAZE_REACH / 2, 31, 0])).toBeCloseTo(.5)
  expect(harbourHaze([berth], [180 + HAZE_REACH * .6, 31, 150 + HAZE_REACH * .8])).toBeCloseTo(0)
  expect(harbourHaze([berth], [100 - HAZE_REACH * 2, 31, 0])).toBe(0)
  expect(harbourHaze([mill], [140, 40, 0])).toBe(0)
  expect(harbourHaze(new Set([mill, berth]), [140, 40, 0])).toBe(1)
})

test('the haze dims a clear day, names itself at the quay and leaves heavier weather alone', () => {
  const haze = patterns.harbourHaze
  const quay = underHarbourHaze(clearWeather, 1)
  expect(quay).toMatchObject({ cloud: haze.cloud, fog: haze.fog, ash: haze.ash, wind: clearWeather.wind })
  expect(quay.label).toBe('Klarer Himmel · Kohlenrauch am Kai')
  const edge = underHarbourHaze(clearWeather, .25)
  expect(edge.fog).toBeCloseTo(haze.fog * .25)
  expect(edge.label).toBe(clearWeather.label)
  expect(underHarbourHaze(clearWeather, 0)).toBe(clearWeather)
  expect(underHarbourHaze(clearWeather, -.4)).toBe(clearWeather)
  const storm = { ...clearWeather, ...patterns.monsoon }
  expect(underHarbourHaze(storm, 1)).toMatchObject({ cloud: storm.cloud, fog: storm.fog, rain: storm.rain, ash: haze.ash })
  const island = { ...clearWeather, ...haze }
  expect(underHarbourHaze(island, 1).label).toBe(haze.label)
})

test('only a liner port lies under harbour haze island-wide, on some days', () => {
  const days = (seed: string) => {
    const weather = new IslandWeather(seed, 'temperate')
    let hazy = 0
    for (let phase = 0; phase < 400; phase++) hazy += Number(weather.sample(phase * WEATHER_PHASE + WEATHER_PHASE - 1).label.startsWith(patterns.harbourHaze.label))
    return hazy
  }
  expect(days('K7QM2XA')).toBe(0)
  expect(days('K7QM2XA~liner')).toBeGreaterThan(20)
  expect(days('K7QM2XA~liner')).toBeLessThan(120)
})
