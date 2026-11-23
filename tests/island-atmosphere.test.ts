import { IDBFactory } from 'fake-indexeddb'
import { expect, test } from 'vitest'
import { Room } from '../server/room'
import { decodeRoom } from '../server/room-record'
import { Session } from '../src/game/session'
import { readClientMessage } from '../src/multiplayer/protocol'
import type { RoomRecord, ServerMessage } from '../src/multiplayer/protocol'
import { makeRecord } from '../src/save/save-record'
import { SaveService } from '../src/save/save-service'
import { atmosphereForBiome } from '../src/world/biome-atmosphere'
import { biomes } from '../src/world/biomes'
import type { BiomeId } from '../src/world/biomes'
import { GENERATOR_VERSION } from '../src/world/grid'
import { timeForSky } from '../src/world/night-sky'
import { IslandWeather, WEATHER_PHASE } from '../src/world/weather'
import { patterns } from '../src/world/weather-patterns'
import type { PatternId } from '../src/world/weather-patterns'

test('every biome automatically samples its own weather, sky and effects deterministically', () => {
  const palette = new Set<number>()
  for (const biome of ['temperate' as const, ...Object.keys(biomes) as BiomeId[]]) {
    const first = new IslandWeather('Atmosphärenstichprobe', biome)
    const second = new IslandWeather('Atmosphärenstichprobe', biome)
    const { weather, effects, sky, palette: colors } = first.atmosphere
    const allowedWeather = new Set((Object.keys(weather) as PatternId[]).filter(id => weather[id]).map(id => patterns[id].label))
    palette.add(colors[1])
    for (let i = 0; i < 50; i++) {
      const time = i * WEATHER_PHASE + 18
      const dayTime = [112, 235, 360][i % 3]
      const options = [sky.day, sky.dusk, sky.night][i % 3]
      const frame = first.sample(time, dayTime)
      expect(frame).toEqual(second.sample(time, dayTime))
      expect([...allowedWeather].some(label => frame.label === label || frame.label.startsWith(label + ' · '))).toBe(true)
      expect(['quiet', ...Object.keys(options ?? {})]).toContain(frame.sky.effect)
      expect(effects).toContain(frame.effect.id)
    }
  }
  expect(palette.size).toBeGreaterThanOrEqual(10)
  expect(atmosphereForBiome('rotbruch')).toMatchObject({ weather: { dryStorm: expect.any(Number) }, sky: { day: { sulfurSky: expect.any(Number) } } })
  expect(atmosphereForBiome('alpen')).toMatchObject({ weather: { blizzard: expect.any(Number) }, sky: { day: { sunDogs: expect.any(Number) } } })
})

test('a new island saves three independent automatic settings and keeps manual choices on reload', async () => {
  const service = new SaveService(new IDBFactory())
  const island = new Session('effects', 'Lichtbucht', 'suedsee:Probe', 'free')
  expect(island.snapshot()).toMatchObject({ weatherOverride: null, skyOverride: null, effectOverride: null })
  island.island.applyAtmosphere({ weatherOverride: 'rain', skyOverride: 'pearlSky', effectOverride: 'none',
    time: timeForSky(360, 'pearlSky') })
  await service.put(makeRecord(island.snapshot(), 1), 0)
  const copy = new Session(island.id, island.name, island.seed, island.mode, await service.load(island.id))
  expect(copy.weather.sample(0, copy.time)).toMatchObject({ rain: .78, sky: { effect: 'pearlSky', strength: 1 },
    effect: { id: 'none', strength: 0 } })
  copy.island.applyAtmosphere({ effectOverride: 'iceDust' })
  expect(copy.weather.sample(0, copy.time)).toMatchObject({ rain: .78, sky: { effect: 'pearlSky' },
    effect: { id: 'iceDust', strength: .85 } })
})

test('multiplayer validates effect permissions and keeps the island setting through state, disk and rejoin', () => {
  const record: RoomRecord = { code: 'A234567', seed: 'wald', generator: GENERATOR_VERSION, time: 78,
    deltas: [], fires: [], weatherOverride: 'fog', skyOverride: 'moonHalo' }
  const room = new Room(record)
  const profile = { name: 'Runa', avatar: 'runa' } as const
  const peer: ServerMessage[] = []
  room.join('admin', profile, () => {}, undefined, { admin: true })
  room.join('peer', profile, message => peer.push(message))
  const stored: RoomRecord[] = []
  const write = (value: RoomRecord) => stored.push(value)
  const command = { type: 'island-effect', effect: 'spores' } as const
  expect(readClientMessage(JSON.stringify(command))).toEqual(command)
  expect(readClientMessage('{"type":"island-effect","effect":"constructor"}')).toBeNull()
  room.administer('peer', command, write)
  expect(stored).toHaveLength(0)
  room.administer('admin', command, write)
  room.tick(.05)
  const expected = { weatherOverride: 'fog', skyOverride: 'moonHalo', effectOverride: 'spores' }
  expect(peer.find(message => message.type === 'state')).toMatchObject(expected)
  const decoded = decodeRoom(record.code, JSON.stringify({ ...stored[0], format: 1 }))
  expect(decoded.recovered).toBe(false)
  expect(new Room(decoded.record).join('late', profile, () => {})).toMatchObject(expected)
  room.administer('admin', { type: 'island-effect', effect: null }, write)
  expect(stored[1]).toMatchObject({ ...expected, effectOverride: null })
})
