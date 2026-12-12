import { IDBFactory } from 'fake-indexeddb'
import { expect, test } from 'vitest'
import { Room } from '../server/room'
import { Session } from '../src/game/session'
import { IslandClock } from '../src/game/island-clock'
import { readClientMessage } from '../src/multiplayer/protocol'
import type { RoomRecord, ServerMessage } from '../src/multiplayer/protocol'
import { makeRecord, parseRecord } from '../src/save/save-record'
import { SaveService } from '../src/save/save-service'
import { Block } from '../src/world/blocks'
import { AREA, GENERATOR_VERSION, HEIGHT, columnIndex } from '../src/world/grid'
import { WATERLINE } from '../src/world/ocean'
import { seedHash } from '../src/world/noise'
import { DAY_LENGTH, DAYLIGHT_RATE, nightSky, timeForSky, validSkyOverride } from '../src/world/night-sky'
import { IslandWeather, WEATHER_BLEND, WEATHER_PHASE } from '../src/world/weather'
import { atmosphereForBiome } from '../src/world/biome-atmosphere'
import { World } from '../src/world/world'

const phases = 240

test('weather follows the island climate and covers clouds, fog, wind and precipitation combinations', () => {
  const collect = (biome: 'wueste' | 'mediterran' | 'frostfjord' | 'regenwald') => {
    const climate = new IslandWeather('Wettersammlung', biome)
    return Array.from({ length: phases }, (_, phase) => climate.sample(phase * WEATHER_PHASE + WEATHER_BLEND, 120))
  }
  const temperate = collect('mediterran')
  const tropical = collect('regenwald')
  const cold = collect('frostfjord')
  const dry = collect('wueste')
  const labels = new Set([...temperate, ...tropical, ...cold, ...dry].map(frame => frame.label))
  expect(labels.size).toBeGreaterThanOrEqual(17)
  expect(temperate.some(frame => frame.fog > .65 && frame.rain > 0)).toBe(true)
  expect(tropical.some(frame => frame.rain === 1 && frame.storms === 1 && frame.wind === 1)).toBe(true)
  expect(cold.some(frame => frame.snow > .95 && frame.wind > .8)).toBe(true)
  expect(cold.some(frame => frame.snow > .3 && frame.rain > .2)).toBe(true)
  expect(dry.every(frame => frame.snow === 0 && frame.rain < 1)).toBe(true)
  expect(dry.filter(frame => frame.rain > 0).length).toBeLessThan(tropical.filter(frame => frame.rain > 0).length)
})

test('independently joining clients see identical weather, with continuous changes between phases', () => {
  const weather = new IslandWeather('Wetterprobe', 'regenwald')
  const lateJoin = new IslandWeather('Wetterprobe', 'regenwald')
  for (let phase = 30; phase > 0; phase--) {
    const boundary = phase * WEATHER_PHASE
    expect(weather.sample(boundary)).toEqual(lateJoin.sample(boundary))
    const previous = weather.sample(boundary - .01)
    const next = weather.sample(boundary + WEATHER_BLEND)
    const middle = lateJoin.sample(boundary + WEATHER_BLEND * .5)
    expect(weather.sample(boundary + WEATHER_BLEND * .5)).toEqual(middle)
    expect(lateJoin.sample(boundary).rain).toBeCloseTo(previous.rain, 10)
    expect(middle.rain).toBeCloseTo((previous.rain + next.rain) / 2, 10)
    expect(middle.east).toBeCloseTo((previous.east + next.east) / 2, 10)
  }
})

test('automatic weather and its wind last several minutes per phase', () => {
  const weather = new IslandWeather('Wetterprobe', 'regenwald')
  expect(WEATHER_PHASE).toBe(384)
  expect(weather.windAt(300)).toEqual(weather.windAt(0))
  expect(weather.windAt(WEATHER_PHASE + WEATHER_BLEND)).not.toEqual(weather.windAt(0))
})

test('storm flashes have a consistent direction and are followed by distinct thunder events', () => {
  const weather = new IslandWeather('Wetterprobe', 'regenwald')
  weather.setOverride('thunder')
  let lastThunder: number | undefined
  let lastFlash = -Infinity
  let flashes = 0, thunder = 0
  let flashing = false
  for (let step = 0; step <= 36_000; step++) {
    const time = step * .05
    const frame = weather.sample(time)
    if (frame.flash > 0 && !flashing) {
      expect(frame.lightningBearing).toBeDefined()
      lastFlash = time
      flashes++
    }
    flashing = frame.flash > 0
    if (frame.thunder !== undefined && frame.thunder !== lastThunder) {
      lastThunder = frame.thunder
      expect(time - lastFlash).toBeGreaterThan(.45)
      expect(time - lastFlash).toBeLessThan(2.4)
      thunder++
    }
  }
  expect(flashes).toBeGreaterThan(0)
  expect(thunder).toBeGreaterThan(0)
})

test('precipitation ceilings include built sky roofs and respect open ocean and unloaded columns', () => {
  const world = new World('Wetterdach', 'birkenhain:Sommer')
  expect(world.precipitationCeiling(0, 0)).toBe(HEIGHT)
  const cx = world.request(0, 0)
  // A structure can stand above the natural surface. Give the column a known floor and a raised stone step.
  const data = new Uint16Array(48 * AREA)
  data.fill(Block.Stone, 0, 37 * AREA)
  data[columnIndex(0, 37, 0)] = Block.SlateAshlar
  world.acceptData(0, 0, cx.revision, data, null, new Map())
  expect(world.precipitationCeiling(1, 0)).toBe(37)
  expect(world.precipitationCeiling(0, 0)).toBe(38)
  world.set(0, 901, 0, Block.Boards)
  expect(world.precipitationCeiling(0, 0)).toBe(902)
  world.set(0, 901, 0, Block.Air)
  expect(world.precipitationCeiling(0, 0)).toBe(38)
  expect(world.precipitationCeiling(world.max + 3, 0)).toBe(WATERLINE + 1)
})

test('weather time is synced and remains monotonic when the day wraps and the room restarts', () => {
  const room = new Room({ code: 'A234567', seed: 'frostfjord:Wetterprobe', generator: GENERATOR_VERSION,
    time: DAY_LENGTH - .01, weatherTime: 611, deltas: [], fires: [] })
  const one: ServerMessage[] = [], two: ServerMessage[] = []
  const player = { name: 'Runa', avatar: 'runa' } as const
  expect(room.join('one', player, message => one.push(message)).weatherTime).toBe(611)
  expect(room.join('two', player, message => two.push(message)).weatherTime).toBe(611)
  room.tick(.05)
  const a = one.find(message => message.type === 'state')
  const b = two.find(message => message.type === 'state')
  expect(a).toEqual(b)
  expect(a?.time).toBeCloseTo(.0025, 9)
  expect(a?.weatherTime).toBeCloseTo(611.05)
  expect(a?.windTravel.some(component => Math.abs(component) > 0)).toBe(true)
  const late = new Room(room.snapshot()).join('late', player, () => {})
  expect(late.weatherTime).toBeCloseTo(611.05)
  expect(late.windTravel).toEqual(a?.windTravel)
})

test('render clocks share cloud drift and wrap daylight, bound prediction and reset on rejoin', () => {
  const first = new IslandClock()
  const late = new IslandClock()
  const a = new IslandWeather('Wetter', 'regenwald')
  const b = new IslandWeather('Wetter', 'regenwald')
  const moment = { time: DAY_LENGTH - .01, weatherTime: 611, windTravel: [812, -54] as [number, number] }
  first.receive(moment, 1_000, true)
  late.receive(moment, 124_000, true)
  const frame = first.sample(1_050, a)
  expect(late.sample(124_050, b)).toEqual(frame)
  expect(frame.time).toBeCloseTo(.0025, 9)
  const frozen = first.sample(5_000, a)
  expect(frozen.weatherTime).toBeCloseTo(611.1)
  expect(first.sample(20_000, a)).toEqual(frozen)
  first.receive({ ...moment, weatherTime: 611.05 }, 20_000)
  expect(first.sample(20_000, a).weatherTime).toBeCloseTo(611.1)
  first.receive({ ...moment, weatherTime: 100 }, 21_000, true)
  expect(first.sample(21_000, a).weatherTime).toBe(100)
})

test('a local world recovers its weather time from IndexedDB and accepts older saves', async () => {
  const service = new SaveService(new IDBFactory())
  const session = new Session('test', 'Bucht', 'regenwald:Bucht', 'collect')
  session.weatherTime = 420
  session.windTravel = [.6, 5]
  const record = makeRecord(session.snapshot(), 1)
  await service.put(record, 0)
  const recovered = new Session(session.id, session.name, session.seed, session.mode, await service.load(session.id))
  expect(recovered.weatherTime).toBe(420)
  expect(recovered.windTravel).toEqual([.6, 5])
  expect(recovered.weather.sample(recovered.weatherTime)).toEqual(session.weather.sample(420))
  const old = parseRecord({ ...record, weatherTime: undefined, windTravel: undefined }, session.id)
  expect(new Session(old.id, old.name, old.seed, old.mode, old)).toMatchObject({ weatherTime: 0, windTravel: [0, 0] })
  expect(() => parseRecord({ ...record, weatherTime: -1 }, session.id)).toThrow()
  expect(() => parseRecord({ ...record, windTravel: [0, Infinity] }, session.id)).toThrow()
})

test('rare skies are deterministic and follow daylight, cloud cover and polar climate', () => {
  const seed = seedHash('Nachtprobe')
  let polarNights = 0, warmNights = 0, sunsets = 0
  const events = new Set<string>()
  const polar = atmosphereForBiome('alpen').sky
  const warm = atmosphereForBiome('suedsee').sky
  const aurora = (effect: string) => effect === 'aurora' || effect === 'violetAurora'
  for (let day = 0; day < 360; day++) {
    const elapsed = (time: number) => (day * DAY_LENGTH + time) / DAYLIGHT_RATE
    const clear = nightSky(seed, elapsed(360), 360, .06, 0, polar)
    const cloudy = nightSky(seed, elapsed(360), 360, 1, .6, polar)
    const tropical = nightSky(seed, elapsed(360), 360, .06, 0, warm)
    expect(clear.stars).toBeGreaterThan(.9)
    expect(cloudy.stars).toBe(0)
    expect(cloudy.strength).toBe(0)
    if (aurora(clear.effect)) polarNights++
    if (aurora(tropical.effect)) warmNights++
    events.add(clear.effect)
    const evening = nightSky(seed, elapsed(235), 235, .06, 0, polar)
    if (evening.strength > .5) sunsets++
    events.add(evening.effect)
    expect(nightSky(seed, elapsed(120), 120, .06, 0, polar).stars).toBe(0)
    expect(nightSky(seed, elapsed(235), 235, 1, .6, polar).strength).toBe(0)
  }
  expect(polarNights).toBeGreaterThan(warmNights)
  expect(polarNights).toBeLessThan(180)
  expect(sunsets).toBeGreaterThan(0)
  expect(sunsets).toBeLessThan(180)
  expect(events).toEqual(new Set(['quiet', ...Object.keys(polar.night ?? {}), ...Object.keys(polar.dusk ?? {})]))
})

test('a selected sky belongs to the island, is announced to peers and survives loading', async () => {
  const record: RoomRecord = { code: 'A234567', seed: 'Nachtprobe', generator: GENERATOR_VERSION,
    time: 78, deltas: [], fires: [], weatherOverride: 'thunder' }
  const room = new Room(record)
  const profile = { name: 'Runa', avatar: 'runa' } as const
  const messages: ServerMessage[] = []
  room.join('admin', profile, () => {}, undefined, { admin: true })
  room.join('peer', profile, message => messages.push(message))
  expect(readClientMessage('{"type":"island-sky","sky":"violetAurora"}')).toEqual({ type: 'island-sky', sky: 'violetAurora' })
  expect(readClientMessage('{"type":"island-sky","sky":"constructor"}')).toBeNull()
  const saved: RoomRecord[] = []
  room.administer('peer', { type: 'island-sky', sky: 'violetAurora' }, value => saved.push(value))
  expect(saved).toHaveLength(0)
  room.administer('admin', { type: 'island-sky', sky: 'violetAurora' }, value => saved.push(value))
  expect(saved[0]).toMatchObject({ skyOverride: 'violetAurora', time: 360, weatherOverride: 'thunder' })
  room.tick(.05)
  const state = messages.find(message => message.type === 'state')
  expect(state).toMatchObject({ skyOverride: 'violetAurora', weatherOverride: 'thunder' })
  const late = new Room(room.snapshot()).join('late', profile, () => {})
  expect(late).toMatchObject({ skyOverride: 'violetAurora', weatherOverride: 'thunder' })

  const service = new SaveService(new IDBFactory())
  const local = new Session('test', 'Bucht', record.seed, 'collect')
  local.weather.setOverride('thunder')
  local.weather.skyOverride = 'goldSunset'
  local.time = timeForSky(local.time, local.weather.skyOverride)
  await service.put(makeRecord(local.snapshot(), 1), 0)
  const copy = new Session(local.id, local.name, local.seed, local.mode, await service.load(local.id))
  expect(copy.weather.sample(0, copy.time)).toMatchObject({ rain: .82, sky: { effect: 'goldSunset', strength: 1 } })
  room.administer('admin', { type: 'island-sky', sky: null }, value => saved.push(value))
  expect(saved[1]).toMatchObject({ skyOverride: null, weatherOverride: 'thunder' })
  expect(validSkyOverride('inexistent')).toBe(false)
})
