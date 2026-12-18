import { expect, test } from 'vitest'
import { Room } from '../server/room'
import { decodeRoom } from '../server/room-record'
import { GENERATOR_VERSION } from '../src/world/grid'
import { moonBiomes } from '../src/world/moon/biomes'
import { readClientMessage, ROOM_SIZE, type RoomRecord } from '../src/multiplayer/protocol'

test('a launch carries either no destination or one valid room code, never a sailing course', () => {
  const request = (fields: object) => readClientMessage(JSON.stringify({ type: 'launch', ...fields }))
  expect(request({})).toEqual({ type: 'launch' })
  expect(request({ code: 'A234567', islandRevision: 4 })).toMatchObject({ code: 'A234567', islandRevision: 4 })
  for (const fields of [{ code: '' }, { code: 4 }, { course: 80 }, { liner: true }, { islandRevision: -1 }]) {
    expect(request(fields)).toBeNull()
  }
})

const pilot = { name: 'Mira', avatar: 'mira' } as const

test('only the server selects a lunar room and its first route', () => {
  const host = (options: object) => readClientMessage(JSON.stringify({ type: 'host', ...pilot, seed: 'Hafen~rakete', ...options }))
  expect(host({})?.type).toBe('host')
  expect(host({ lunar: true })).toBeNull()
  expect(host({ location: { cell: [0, 0], moon: 'M234567' } })).toBeNull()
  for (const biome of Object.keys(moonBiomes)) {
    expect(host({ biome })).toBeNull()
    expect(readClientMessage(JSON.stringify({ type: 'island-reset', seed: 'Hafen', width: 512, shape: 'oval', biome }))).toBeNull()
  }
})

const port: RoomRecord = { code: 'A234567', seed: 'Himmelsbrücke~rakete', generator: GENERATOR_VERSION,
  width: 256, shape: 'oval', biome: 'temperate', time: 78, deltas: [], fires: [], mode: 'collect', location: { cell: [0, 0] } }
const moon: RoomRecord = { ...port, code: 'M234567', seed: 'Astra', biome: 'prismenhain' }

test('repairing damaged world data preserves both the island route and the moon station', () => {
  const recover = (room: RoomRecord) => decodeRoom(room.code, JSON.stringify({ ...room, format: 1, time: -1 }))
  const island = recover({ ...port, location: { cell: [0, 0], moon: moon.code } })
  expect(island).toMatchObject({ recovered: true, record: { location: { moon: moon.code } } })
  const repaired = recover(moon)
  expect(repaired).toMatchObject({ recovered: true, record: { biome: moon.biome, seed: moon.seed } })
  const orbital = new Room(repaired.record, true)
  const arrival = orbital.join('pilot', pilot, () => {}, 'pilot')
  expect(arrival.recovered).toBe(true)
  expect(orbital.rocketDeparture('pilot')).toEqual(pilot)
})

test('a flight lands beside the rocket with room for everyone, away from the rowing boat', { timeout: 30000 }, () => {
  const island = new Room(port)
  island.join('visitor', pilot, () => {}, 'visitor', { dock: true })
  expect(() => island.rocketDeparture('visitor')).toThrow('Raketenstation')
  island.leave('visitor')
  for (const room of [island, new Room(moon)]) {
    const landings = new Set<string>()
    for (let i = 0; i < ROOM_SIZE; i++) {
      const id = 'pilot' + i
      const { pose, biome } = room.join(id, pilot, () => {}, id, { rocket: true })
      landings.add(pose.position.join('/'))
      if (room.lunar) {
        const [x, , z] = pose.position
        const tip = Math.atan2(14 - 1.62, Math.hypot(x - .5, z - .5))
        expect(tip - pose.pitch).toBeLessThan(69 * Math.PI / 360)
      }
      expect(room.rocketDeparture(id)).toEqual(pilot)
      expect(() => room.departure(id)).toThrow('Anleger')
      expect(biome).toBe(room === island ? 'temperate' : 'prismenhain')
    }
    expect(landings.size).toBe(ROOM_SIZE)
  }
})

test('the first departure can be verified on a west pier before the next simulation tick', () => {
  const room = new Room({ ...port, seed: 'Polar0~rakete' })
  const { pose } = room.join('pilot', pilot, () => {}, 'pilot')
  room.command('pilot', { type: 'resume' })
  const [x, y, z] = pose.position
  room.input('pilot', { type: 'input', pose: { ...pose, position: [x - 19, y, z] }, item: 0,
    slot: 0, motion: 'Idle', mine: false, place: false, force: false, target: null })
  room.command('pilot', { type: 'stop' })
  expect(room.rocketDeparture('pilot')).toEqual(pilot)
})

test('a linked station survives a new island layout and an administrator cannot replace a moon with an island', { timeout: 30000 }, () => {
  const island = new Room(port)
  let checkpoint: RoomRecord | undefined
  const write = (value: RoomRecord) => { checkpoint = value }
  island.linkMoon(moon.code, write)
  expect(checkpoint?.location?.moon).toBe(moon.code)
  const reset = { type: 'island-reset', seed: 'Wildnis', width: 256, shape: 'oval', biome: 'temperate' } as const
  island.join('admin', pilot, () => {}, 'pilot', { admin: true })
  island.administer('admin', reset, write)
  expect(checkpoint?.islandRevision).toBe(1)
  expect(checkpoint?.location?.moon).toBe(moon.code)
  const reopened = new Room(checkpoint!)
  reopened.join('guest', pilot, () => {}, 'guest', { rocket: true })
  expect(reopened.rocketDeparture('guest')).toEqual(pilot)

  const orbital = new Room(moon)
  orbital.join('admin', pilot, () => {}, 'pilot', { admin: true })
  orbital.administer('admin', reset, write)
  expect(orbital.snapshot().biome).toBe('prismenhain')
  expect(orbital.revision).toBe(0)
})
