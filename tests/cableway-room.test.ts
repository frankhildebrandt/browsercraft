import { expect, test } from 'vitest'
import { Room } from '../server/room'
import type { Input, ServerMessage } from '../src/multiplayer/protocol'
import { Block } from '../src/world/block-ids'
import { cablewayPlatform, cablewayRunningTime, cablewaySeat, CABLEWAY_DWELL } from '../src/world/cableway/service'
import { GENERATOR_VERSION, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'

test('two passengers reach a generated summit, exit onto different platform cells and board the return cabin', () => {
  const seed = 'Hochgrat~wild', generator = GENERATOR_VERSION
  const room = new Room({ seed, generator, code: 'G123456', width: 1024, shape: 'oval', biome: 'alpen', time: 0, deltas: [], fires: [] })
  const terrain = new Terrain(seed, generator, 1024, 'oval', 'alpen')
  const [route] = terrain.cableways
  expect(route).toBeDefined()
  const inbox: Record<string, ServerMessage[]> = { a: [], b: [] }
  const last = (id: string) => inbox[id].filter(m => m.type === 'cableway-move').at(-1)
  const input = (id: string, position: Vec3, movementRevision: number) => {
    const message: Input = { type: 'input', pose: { position, yaw: 0, pitch: 0 }, item: Block.Stone, target: null,
      motion: 'Idle', mine: false, place: false, force: false, slot: 0, movementRevision }
    room.input(id, message)
  }
  for (const id of Object.keys(inbox)) {
    room.join(id, { name: id, avatar: 'runa' }, message => inbox[id].push(message))
    room.command(id, { type: 'cableway-board', line: route.id, station: 'valley' })
    expect(last(id)).toBeUndefined()
    input(id, cablewayPlatform(route, 'valley'), 0)
    room.command(id, { type: 'cableway-board', line: route.id, station: 'valley' })
    expect(last(id)?.ride).toMatchObject({ kind: 'cableway', line: route.id })
  }
  expect(last('a')!.ride!.seat).not.toBe(last('b')!.ride!.seat)
  const duration = cablewayRunningTime(route)
  room.tick(CABLEWAY_DWELL + duration / 2)
  room.command('a', { type: 'cableway-exit' })
  input('a', route.valley, 1)
  const state = inbox.a.filter(message => message.type === 'state').at(-1)!
  expect(state.peers.find(p => p.id === 'a')?.pose.position).toEqual(cablewaySeat(route, state.weatherTime, last('a')!.ride!.seat))
  room.tick(duration / 2 + .1)
  for (const id of Object.keys(inbox)) {
    room.command(id, { type: 'cableway-exit' })
    expect(last(id), 'exit for ' + id).toMatchObject({ movementRevision: 2, label: 'Bergstation · ' + route.name })
    expect(last(id)!.ride).toBeUndefined()
  }
  expect(last('a')!.pose.position).not.toEqual(last('b')!.pose.position)
  room.command('a', { type: 'cableway-board', line: route.id, station: 'mountain' })
  expect(last('a')?.ride).toBeDefined()
  room.tick(CABLEWAY_DWELL + duration)
  room.command('a', { type: 'cableway-exit' })
  expect(last('a')).toMatchObject({ label: 'Talstation · ' + route.name, movementRevision: 4, pose: { position: cablewayPlatform(route, 'valley') } })
}, 60000)
