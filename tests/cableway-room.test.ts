import { expect, test } from 'vitest'
import { Room } from '../server/room'
import type { Input, ServerMessage } from '../src/multiplayer/protocol'
import { Block } from '../src/world/block-ids'
import { cablewayFrame, cablewayPlatform, cablewaySeat, cablewayTimetable, CABLEWAY_DWELL } from '../src/world/cableway/service'
import { GENERATOR_VERSION, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { terrainReader, walk } from './metro-walk'

test('passengers board from the station path, ride separate cabins and return to the valley', () => {
  const seed = 'Hochgrat~wild', generator = GENERATOR_VERSION
  const room = new Room({ seed, generator, code: 'G123456', width: 1024, shape: 'oval', biome: 'alpen', time: 0, deltas: [], fires: [] })
  const terrain = new Terrain(seed, generator, 1024, 'oval', 'alpen')
  const [route] = terrain.cableways
  expect(route).toBeDefined()
  const path = route.approaches![0].map(([x, y, z]): Vec3 => [x + .5, y + 1, z + .5]).reverse()
  const platform = walk(terrainReader(terrain), [...path, cablewayPlatform(route, 'valley', 2.25)])
  const inbox: Record<string, ServerMessage[]> = { a: [], b: [], c: [] }
  const last = (id: string) => inbox[id].filter(m => m.type === 'cableway-move').at(-1)
  const input = (id: string, position: Vec3, movementRevision: number) => {
    const message: Input = { type: 'input', pose: { position, yaw: 0, pitch: 0 }, item: Block.Stone, target: null,
      motion: 'Idle', mine: false, place: false, force: false, slot: 0, movementRevision }
    room.input(id, message)
  }
  for (const id of ['a', 'b']) {
    room.join(id, { name: id, avatar: 'runa' }, message => inbox[id].push(message))
    room.command(id, { type: 'cableway-board', line: route.id, station: 'valley' })
    expect(last(id)).toBeUndefined()
    input(id, platform, 0)
    room.command(id, { type: 'cableway-board', line: route.id, station: 'valley' })
    expect(last(id)?.ride).toMatchObject({ kind: 'cableway', line: route.id, car: 0 })
  }
  expect(last('a')!.ride!.seat).not.toBe(last('b')!.ride!.seat)
  const { headway, mountainArrival, downhill } = cablewayTimetable(route)
  room.tick(headway + .1)
  room.join('c', { name: 'c', avatar: 'runa' }, message => inbox.c.push(message))
  input('c', cablewayPlatform(route, 'valley'), 0)
  room.command('c', { type: 'cableway-board', line: route.id, station: 'valley' })
  expect(last('c')!.ride).toMatchObject({ car: 3, seat: last('a')!.ride!.seat })
  room.command('a', { type: 'cableway-exit' })
  input('a', route.valley, 1)
  const state = inbox.a.filter(message => message.type === 'state').at(-1)!
  expect(state.peers.find(p => p.id === 'a')?.pose.position).toEqual(cablewaySeat(cablewayFrame(route, state.weatherTime, 0), last('a')!.ride!.seat))
  room.tick(mountainArrival - headway)
  room.command('c', { type: 'cableway-exit' })
  expect(inbox.c.at(-1)).toMatchObject({ type: 'notice', message: 'Aussteigen ist an der nächsten Seilbahnstation möglich.' })
  for (const id of ['a', 'b']) {
    room.command(id, { type: 'cableway-exit' })
    expect(last(id), 'exit for ' + id).toMatchObject({ movementRevision: 2, label: 'Bergstation · ' + route.name })
    expect(last(id)!.ride).toBeUndefined()
  }
  expect(last('a')!.pose.position).not.toEqual(last('b')!.pose.position)
  room.command('a', { type: 'cableway-board', line: route.id, station: 'mountain' })
  expect(last('a')?.ride).toBeDefined()
  room.tick(CABLEWAY_DWELL + downhill)
  room.command('a', { type: 'cableway-exit' })
  expect(last('a')).toMatchObject({ label: 'Talstation · ' + route.name, movementRevision: 4, pose: { position: cablewayPlatform(route, 'valley') } })
}, 60000)
