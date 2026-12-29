import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { IslandNetwork } from '../server/island-network'
import { Room } from '../server/room'
import { RoomStore } from '../server/room-store'
import { blocks } from '../src/blocks/catalog'
import { LinerPassage } from '../src/game/liner-passage'
import { CRUISE, ahead } from '../src/game/liner-track'
import type { LinerBerth, LinerFrame } from '../src/game/liner-track'
import type { Pose } from '../src/game/player'
import { readClientMessage } from '../src/multiplayer/protocol'
import type { RoomRecord } from '../src/multiplayer/protocol'
import { linerPortSeed } from '../src/world/expedition-density'
import { GENERATOR_VERSION } from '../src/world/grid'
import { discoverIslandDimensions } from '../src/world/island-size'
import { LINER_ID, LINER_ISLAND, linerAtHelm, linerPortDimensions } from '../src/world/liner-port'
import { ISLAND_SEPARATION, SAILING_RANGE, chartDistance, islandPosition, linerReach } from '../src/world/sea-chart'
import type { IslandLocation } from '../src/world/sea-chart'
import { Terrain } from '../src/world/terrain'
import { clearWeather } from '../src/world/weather'
import { World } from '../src/world/world'

const home = 'A234567'
const record = (code: string, location?: IslandLocation): RoomRecord =>
  ({ code, seed: code, generator: GENERATOR_VERSION, time: 78, deltas: [], fires: [], mode: 'collect', location })
const empty = () => 0
const profile = { name: 'Mira', avatar: 'mira' } as const

function withStore(run: (store: RoomStore, directory: string) => void) {
  const directory = mkdtempSync(join(tmpdir(), 'wuerfelwild-liner-'))
  try { run(new RoomStore(directory), directory) } finally { rmSync(directory, { recursive: true, force: true }) }
}

test('the liner always finds a port beyond every rowing route and keeps the way home', () => withStore((store, directory) => {
  store.write(record(home, { cell: [0, 0] }))
  const network = new IslandNetwork(store)
  const origin = islandPosition({ cell: [0, 0] })
  const letters = 'ABCDEFGH'
  const codes = Array.from({ length: 40 }, (_, index) => `L2345${letters[index >> 3]}${letters[index & 7]}`)
  const found = codes.map(code => {
    const location = network.exploreByLiner(home, 90)
    store.write(record(code, location))
    network.add({ code, name: code, mode: 'collect', count: 0, location })
    return location
  })
  const distances = found.map(location => chartDistance(origin, islandPosition(location)))
  expect(found.every(location => location.liner && location.parent === home)).toBe(true)
  expect(Math.min(...distances)).toBeGreaterThan(SAILING_RANGE)
  expect(Math.max(...distances)).toBeGreaterThan(linerReach.range)
  for (const [index, location] of found.entries()) {
    for (const other of found.slice(index + 1)) {
      expect(chartDistance(islandPosition(location), islandPosition(other))).toBeGreaterThan(ISLAND_SEPARATION)
    }
  }

  const reopened = new IslandNetwork(new RoomStore(directory))
  expect(reopened.chart(home, empty)?.routes).toEqual([])
  expect(reopened.chart(home, empty, true)?.routes.map(island => island.code).sort()).toEqual([...codes].sort())
  const farthest = codes[distances.indexOf(Math.max(...distances))]
  expect(reopened.canSail(home, farthest)).toBe(false)
  expect(reopened.canSail(home, farthest, true)).toBe(true)
  expect(reopened.canSail(farthest, home, true)).toBe(false)
  reopened.openLinerPort(home)
  expect(reopened.isLinerPort(home)).toBe(true)
  expect(reopened.canSail(farthest, home, true)).toBe(true)
}))

test('islands without a liner berth are no liner destinations', () => withStore(store => {
  store.write(record(home, { cell: [0, 0] }))
  const network = new IslandNetwork(store)
  const rowed = network.explore(home, 10, () => 0, () => .5)
  network.add({ code: 'B234567', name: 'Ruderziel', mode: 'collect', count: 0, location: rowed })
  expect(network.chart(home, empty)?.routes).toHaveLength(1)
  expect(network.chart(home, empty, true)?.routes).toEqual([])
  expect(network.canSail(home, 'B234567', true)).toBe(false)
  expect(() => network.exploreByLiner(home, 360)).toThrow('ungültig')
}))

test('a passage request carries the liner mark and nothing else in its place', () => {
  const course = { type: 'explore', course: 123, liner: true }
  const call = { type: 'sail', code: home, liner: true }
  expect(readClientMessage(JSON.stringify(course))).toEqual(course)
  expect(readClientMessage(JSON.stringify(call))).toEqual(call)
  expect(readClientMessage(JSON.stringify({ ...course, liner: false }))).toBeNull()
  expect(readClientMessage(JSON.stringify({ ...call, liner: 'ja' }))).toBeNull()
})

test('a discovered liner port is never smaller than the berth needs', () => {
  for (const code of ['K7QM2XA', 'ZZT4N6C', 'QW3RT7Y', 'N5BV3CX', 'D3SA1QW', 'M2M2M2M', 'P0LK8JH', 'X6CV2BN']) {
    const seed = linerPortSeed(code)
    const found = discoverIslandDimensions(seed, GENERATOR_VERSION)
    const port = linerPortDimensions(seed, GENERATOR_VERSION)
    expect(Math.min(port.width, port.depth)).toBeGreaterThanOrEqual(LINER_ISLAND)
    if (Math.min(found.width, found.depth) >= LINER_ISLAND) expect(port).toEqual(found)
  }
})

test('passengers step off at the wheel of the moored liner and may only cast off from there', { timeout: 120_000 }, () => {
  const port: RoomRecord = { ...record('L234567', { cell: [0, 0], liner: true }), seed: linerPortSeed('ZZT4N6C'), width: 512 }
  const room = new Room(port)
  const first = room.join('a', profile, () => {}, 'account-a', { dock: true, liner: true })
  const second = room.join('b', profile, () => {}, 'account-b', { dock: true, liner: true })
  const terrain = new Terrain(port.seed, GENERATOR_VERSION, 512)
  const liner = terrain.prefabs.find(prefab => prefab.design.id === LINER_ID)!
  for (const { pose: { position } } of [first, second]) {
    expect(linerAtHelm(liner, position)).toBe(true)
    const [x, y, z] = position.map(Math.floor)
    expect(blocks[liner.writtenBlock([x, y - 1, z])!].solid).toBe(true)
  }
  expect(first.pose.position).not.toEqual(second.pose.position)
  expect(room.linerDeparture('a')).toEqual(profile)
  expect(() => room.departure('a')).toThrow('Anleger')

  const ashore = room.join('c', profile, () => {}, 'account-c', { dock: true })
  expect(linerAtHelm(liner, ashore.pose.position)).toBe(false)
  expect(() => room.linerDeparture('c')).toThrow('Ruderhaus')
})

test('an island without a liner lands a liner passenger at the dock', () => {
  const room = new Room({ ...record('C234567', { cell: [0, 0] }), seed: 'Kiesel', width: 256, shape: 'oval', biome: 'temperate' })
  const arrival = room.join('a', profile, () => {}, 'account-a', { dock: true, liner: true })
  const dock = new World('dock', 'Kiesel', [], GENERATOR_VERSION, true, undefined, 256, 'oval', 'temperate').dock
  expect(dock.atLanding(arrival.pose.position)).toBe(true)
})

const moment = { time: 78, weatherTime: 0, windTravel: [0, 0] as [number, number] }
const helm: Pose = { position: [10, 61.6, -91], yaw: 0, pitch: -.1 }
const berth: LinerBerth = { position: [10.5, 30, -19.5], heading: 0 }
const port: Pose = { position: [-200, 61.6, 90], yaw: Math.PI / 2, pitch: 0 }
const quay: LinerBerth = { position: [-128.5, 30, 90.5], heading: Math.PI / 2 }

/** Step a passage until it reports `event`, collecting the ship of every frame. */
function sailUntil(passage: LinerPassage, event: 'transfer' | 'landed', at: Pose, mooring: LinerBerth) {
  const frames = [passage.view(at, mooring).liner!]
  for (let steps = 0; passage.advance(.25, true) !== event; steps++) {
    expect(steps).toBeLessThan(80)
    frames.push(passage.view(at, mooring).liner!)
  }
  return frames
}

const travelled = (a: LinerFrame, b: LinerFrame) => Math.hypot(b.position[0] - a.position[0], b.position[2] - a.position[2])

test('the passage cranes off the bridge, crosses in haze and settles on the helm of the new port', () => {
  const passage = new LinerPassage({ explore: 90, liner: true }, [0, 0], clearWeather, moment)
  expect(passage.title).toBe('Unkartierte Gewässer')
  expect(passage.view(helm, berth)).toMatchObject({ eye: helm.position, yaw: helm.yaw, pitch: helm.pitch, land: 1, seaMist: 0, progress: 0 })
  expect(passage.view(helm, berth).boat).toBeUndefined()
  expect(passage.view(helm, berth).rider?.visible).toBe(false)

  sailUntil(passage, 'transfer', helm, berth)
  expect(passage.phase).toBe('sea')
  expect(passage.view(helm, berth)).toMatchObject({ land: 0, seaMist: 1, liner: { afloat: 1, way: 1 } })
  for (let i = 0; i < 400; i++) expect(passage.advance(.25, false)).toBeUndefined()
  expect(passage.phase).toBe('sea')

  passage.accepted = true
  expect(passage.advance(.25, false)).toBeUndefined()
  expect(passage.phase).toBe('sea')
  expect(passage.advance(.25, true)).toBeUndefined()
  expect(passage.phase).toBe('arrival')
  expect(passage.label('Birkenhafen')).toBe('Festmachen am Ozeankai')
  expect(passage.view(port, quay)).toMatchObject({ land: 1, seaMist: 1 })
  sailUntil(passage, 'landed', port, quay)
  const landed = passage.view(port, quay)
  expect(landed).toMatchObject({ yaw: port.yaw, seaMist: 0, progress: 1, arrivalProgress: 1, liner: { afloat: 0 } })
  landed.eye.forEach((value, axis) => expect(value).toBeCloseTo(port.position[axis]))
})

test('the ship lies moored while the camera rises, is hauled off to starboard and steams out over the bow', () => {
  const passage = new LinerPassage({ explore: 90, liner: true }, [0, 0], clearWeather, moment)
  const frames = sailUntil(passage, 'transfer', helm, berth)
  expect(frames[0]).toMatchObject({ position: berth.position, heading: berth.heading, afloat: 0, way: 0 })
  expect(frames.findIndex(frame => frame.afloat === 1)).toBeLessThanOrEqual(frames.findIndex(frame => travelled(frames[0], frame) > .01))
  for (let index = 1; index < frames.length; index++) {
    expect(travelled(frames[index - 1], frames[index])).toBeLessThanOrEqual(CRUISE * .25 + 1.5)
    expect(frames[index].way).toBeGreaterThanOrEqual(frames[index - 1].way)
    expect(frames[index].heading).toBeLessThanOrEqual(frames[index - 1].heading)
  }
  const last = frames.at(-1)!
  expect(last.position[0] - berth.position[0]).toBeGreaterThan(40)
  expect(berth.position[2] - last.position[2]).toBeGreaterThan(80)
  expect(last.way).toBeGreaterThan(.95)

  const atSea = passage.view(helm, berth).liner!
  expect(travelled(last, atSea)).toBeLessThan(CRUISE * .5)
  expect(atSea.heading).toBeCloseTo(last.heading, 1)
  passage.advance(2, false)
  const later = passage.view({ ...helm, position: [900, 60, 900] }).liner!
  expect(travelled(atSea, later)).toBeCloseTo(CRUISE * 2)
  const eye = passage.view(helm).eye
  expect(Math.hypot(eye[0] - later.position[0], eye[2] - later.position[2])).toBeLessThan(260)
})

test('she comes in from astern, loses way and gives her berth back to the moored ship', () => {
  const passage = new LinerPassage({ explore: 90, liner: true }, [0, 0], clearWeather, moment)
  sailUntil(passage, 'transfer', helm, berth)
  passage.accepted = true
  while (passage.phase === 'sea') passage.advance(1, true)
  const frames = sailUntil(passage, 'landed', port, quay)
  const [aheadEast, aheadSouth] = ahead(quay.heading)
  const astern = (frame: LinerFrame) =>
    (quay.position[0] - frame.position[0]) * aheadEast + (quay.position[2] - frame.position[2]) * aheadSouth
  expect(astern(frames[0])).toBeGreaterThan(80)
  expect(frames[0]).toMatchObject({ afloat: 1 })
  for (let index = 1; index < frames.length; index++) {
    expect(astern(frames[index])).toBeLessThanOrEqual(astern(frames[index - 1]) + .01)
    expect(frames[index].way).toBeLessThanOrEqual(frames[index - 1].way)
  }
  const docked = frames.find(frame => frame.afloat < 1)!
  expect(docked.position[0]).toBeCloseTo(quay.position[0])
  expect(docked.position[2]).toBeCloseTo(quay.position[2])
  expect(docked.heading).toBeCloseTo(quay.heading)
})

test('an island without a berth only brings the camera down to the passenger', () => {
  const passage = new LinerPassage({ explore: 90, liner: true }, [0, 0], clearWeather, moment)
  sailUntil(passage, 'transfer', helm, berth)
  passage.accepted = true
  while (passage.phase === 'sea') passage.advance(1, true)
  expect(passage.view(port).liner).toBeUndefined()
  for (let steps = 0; passage.advance(.25, true) !== 'landed'; steps++) expect(steps).toBeLessThan(80)
  passage.view(port).eye.forEach((value, axis) => expect(value).toBeCloseTo(port.position[axis]))
})

test('a skipped passage still requests the transfer once and waits for the new port', () => {
  const passage = new LinerPassage({ code: home, name: 'Silberbucht', location: { cell: [3, 0], liner: true }, liner: true },
    [0, 0], clearWeather, moment)
  passage.skipping = true
  expect(passage.advance(.016, false)).toBe('transfer')
  expect(passage.advance(.016, true)).toBeUndefined()
  passage.accepted = true
  expect(passage.advance(.016, false)).toBeUndefined()
  expect(passage.advance(.016, true)).toBe('landed')
})
