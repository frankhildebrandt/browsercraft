import { expect, test } from 'vitest'
import { Room } from '../server/room'
import { metroDoor } from '../src/game/metro-collisions'
import { readClientMessage, type ServerMessage } from '../src/multiplayer/protocol'
import { stationSigns } from '../src/render/metro-station-signs'
import { Block } from '../src/world/block-ids'
import { GENERATOR_VERSION, type Vec3 } from '../src/world/grid'
import { metroTimetable } from '../src/world/metro/timetable'
import { Terrain } from '../src/world/terrain'
import { platformSteps, terrainReader, walk } from './metro-walk'

function passenger(room: Room) {
  const moves: Extract<ServerMessage, { type: 'metro-move' }>[] = []
  const network = room.join('frank', { name: 'Frank', avatar: 'runa' }, message => {
    if (message.type === 'metro-move') moves.push(message)
  }).metro!
  const move = (position: Vec3, yaw = 0) => room.input('frank', { type: 'input', movementRevision: moves.at(-1)?.movementRevision ?? 0,
    pose: { position, yaw, pitch: 0 }, item: Block.Stone, motion: 'Idle', slot: 0, mine: false, place: false,
    force: false, target: null })
  return { moves, network, move }
}

test('only a valid look direction may accompany an exit request', () => {
  const parse = (look?: unknown) => readClientMessage(JSON.stringify({ type: 'metro-exit', look }))
  expect(parse()).toEqual({ type: 'metro-exit' })
  expect(parse({ yaw: Math.PI, pitch: -.15 })).toMatchObject({ look: { yaw: Math.PI, pitch: -.15 } })
  for (const invalid of [null, 1, { yaw: 2 }, { yaw: '1', pitch: 0 }, { yaw: 8, pitch: 0 }, { yaw: 1, pitch: -2 }]) {
    expect(parse(invalid)).toBeNull()
  }
})

test('turning in the carriage opens a direct walk across the platform to the connecting train', () => {
  const room = new Room({ code: 'M234567', seed: 'Wechsel 61~wild', generator: GENERATOR_VERSION, width: 4096,
    biome: 'kreidebruch', shape: 'oval', time: 78, deltas: [], fires: [] })
  const { moves, network, move } = passenger(room)
  const stop = network.stops.find(s => s.sharedPlatform === 'primary')!
  const table = metroTimetable(network.lines[stop.line])
  const at = table.arrival(0, stop.id, 0) + .5
  room.tick(at)
  const frame = table.frame(0, at)
  const face = ([x, , z]: Vec3) => Math.atan2(frame.position[0] - x, frame.position[2] - z)
  const entrance = metroDoor(frame, stop), transfer = metroDoor(frame, stop, -2.14)
  move(entrance, face(entrance))
  room.command('frank', { type: 'metro-board', stop: stop.id })
  expect(moves.at(-1)?.ride?.line).toBe(stop.line)
  const look = { yaw: face(transfer), pitch: -.15 }
  room.command('frank', { type: 'metro-exit', look })
  expect(moves.at(-1)?.pose).toEqual({ position: transfer, ...look })
  const peer = network.stops.find(s => s.sharedPlatform === 'returning' && s.interchange === stop.interchange)!
  const connection = metroTimetable(network.lines[peer.line])
  let next = connection.arrival(0, peer.id, at + 5) + .5
  if (!connection.frame(0, next).returning) next = connection.arrival(0, peer.id, next + 5) + .5
  const door = metroDoor(connection.frame(0, next), peer, -2.14)
  const read = terrainReader(new Terrain('Wechsel 61~wild', undefined, 4096, 'oval', 'kreidebruch'))
  const landing = walk(read, [transfer, door])
  room.tick(next - at)
  move(landing, look.yaw)
  room.command('frank', { type: 'metro-board', stop: peer.id })
  expect(moves.at(-1)).toMatchObject({ movementRevision: 3, ride: { line: peer.line, car: 0 } })
}, 30000)

test('a passenger can leave U1, follow the signs and board the opposite direction of U3', () => {
  const room = new Room({ code: 'M234567', seed: 'urban:Kiesel', generator: GENERATOR_VERSION, width: 3072,
    biome: 'urban', shape: 'wild', time: 78, deltas: [], fires: [] })
  const { moves, network, move } = passenger(room)
  const { lines, stops } = network
  const u1 = metroTimetable(lines[0]), u3 = metroTimetable(lines[2])
  const from = stops[lines[0].stops[0].id], main = stops[lines[0].stops[1].id], ring = stops[main.platformStair!]
  move(metroDoor(u1.frame(0, 0), from))
  room.command('frank', { type: 'metro-board', stop: from.id })
  expect(moves.at(-1)?.ride?.line).toBe(0)
  const at = u1.arrival(0, main.id, 0) + .5
  room.tick(at)
  room.command('frank', { type: 'metro-exit' })
  expect(moves.at(-1)).toMatchObject({ label: main.name, movementRevision: 2 })
  const exit = moves.at(-1)!.pose.position
  const car = u3.cars - 1
  const time = u3.arrival(car, ring.id, at + 30) + .5
  const door = metroDoor(u3.frame(car, time), ring)
  const steps = platformSteps(main, ring)
  const side = ring.platform[0] + 6
  const path: Vec3[] = [exit, [exit[0], exit[1], steps[0][2]], ...steps,
    [side, door[1], steps.at(-1)![2]], [side, door[1], door[2]], door]
  const read = terrainReader(new Terrain('urban:Kiesel', undefined, 3072, 'wild', 'urban'))
  const landing = walk(read, path)
  room.tick(time - at)
  room.command('frank', { type: 'metro-board', stop: ring.id })
  expect(moves).toHaveLength(2)
  move(landing)
  room.command('frank', { type: 'metro-board', stop: ring.id })
  expect(moves.at(-1)).toMatchObject({ movementRevision: 3, ride: { line: 2, car } })
  const signs = stationSigns(network).filter(s => s.title === 'Umstieg' && Math.abs(s.position[2] - ring.platform[2]) < 9)
  expect(signs.some(s => s.line === 2 && s.arrow === '↓')).toBe(true)
  expect(signs.some(s => s.line === 0 && s.arrow === '↑')).toBe(true)
}, 30000)
