import { expect, test } from 'vitest'
import { Room } from '../server/room'
import { EYE } from '../src/game/player'
import type { RoomRecord, ServerMessage } from '../src/multiplayer/protocol'
import { Block } from '../src/world/block-ids'
import { GENERATOR_VERSION, type Vec3 } from '../src/world/grid'
import { leyGateLayout } from '../src/world/prefabs/island/parts/violet-city/ley-gate'
import { Terrain } from '../src/world/terrain'

test('the discovered ley gate retains its rune sequence across a room save and transports another player both ways', () => {
  const seed = 'steppe:Violetter Kranz 143~reich'
  const record: RoomRecord = { code: 'A234567', seed, mode: 'collect', width: 512, depth: 512, shape: 'oval',
    biome: 'steppe', generator: GENERATOR_VERSION, time: 145, deltas: [], fires: [] }
  const city = new Terrain(seed, GENERATOR_VERSION, 512, 'oval', 'steppe').prefabs.find(p => p.design.id === 'violet-ring-city')!
  const { shrine, runes, landing } = leyGateLayout(city)
  function enter(room: Room, id: string) {
    const messages: ServerMessage[] = []
    room.join(id, { name: id, avatar: 'runa' }, m => messages.push(m), (id === 'Explorer' ? '1' : '2').repeat(64))
    function touch(cell: Vec3, y: number, movementRevision = 0) {
      const position: Vec3 = [cell[0] + .5, y, cell[2] + 2.5]
      room.input(id, { type: 'input', pose: { position, yaw: 0, pitch: Math.atan2(cell[1] + .6 - y - EYE, 2) },
        movementRevision, motion: 'Idle', target: cell, item: Block.Air, slot: 0,
        place: true, interact: true, mine: false, force: false })
      room.tick(.25)
    }
    return { messages, touch }
  }
  const room = new Room(record), explorer = enter(room, 'Explorer')
  explorer.touch(shrine, shrine[1])
  expect(explorer.messages).toContainEqual(expect.objectContaining({ type: 'notice', message: expect.stringContaining('Goldstrich') }))
  expect(explorer.messages.some(m => m.type === 'teleport')).toBe(false)
  explorer.touch(runes[0], shrine[1])
  explorer.touch(runes[1], shrine[1])
  const restored = new Room(room.snapshot()), visitor = enter(restored, 'Visitor')
  visitor.touch(runes[2], shrine[1])
  visitor.touch(shrine, shrine[1])
  visitor.touch(landing, landing[1], 1)
  const moves = visitor.messages.filter(m => m.type === 'teleport')
  expect(moves.map(m => m.movementRevision)).toEqual([1, 2])
  expect(moves.map(m => m.pose.position[1])).toEqual([landing[1], shrine[1]])
}, 30000)
