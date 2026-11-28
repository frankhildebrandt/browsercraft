import { expect, test } from 'vitest'
import { Room } from '../server/room'
import { MAX_NPCS } from '../src/game/npcs/npc-census'
import { readClientMessage } from '../src/multiplayer/protocol'
import type { Input, NpcUpdate, RoomRecord, ServerMessage } from '../src/multiplayer/protocol'
import type { NpcPose } from '../src/game/npcs/npc-wire'
import { Block } from '../src/world/block-ids'
import { GENERATOR_VERSION } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'

const record: RoomRecord = { code: 'A234567', seed: 'Kiesel', mode: 'free', generator: GENERATOR_VERSION, time: 78, deltas: [], fires: [] }

function joined() {
  const room = new Room(structuredClone(record))
  const messages: ServerMessage[] = []
  const welcome = room.join('a', { name: 'Runa', avatar: 'runa' }, message => messages.push(message))
  for (let tick = 0; tick < 6; tick++) room.tick(.05)
  return { room, messages, welcome }
}

const updates = (messages: readonly ServerMessage[]) => messages.filter((message): message is NpcUpdate => message.type === 'npcs')

function lastPose(messages: readonly ServerMessage[], npc: number): NpcPose {
  return updates(messages).flatMap(update => update.poses ?? []).filter(pose => pose[0] === npc).at(-1)!
}

function walkTo(room: Room, position: Vec3) {
  const input: Input = { type: 'input', pose: { position, yaw: 0, pitch: 0 }, item: Block.Stone, motion: 'Idle', target: null,
    mine: false, place: false, force: false }
  room.input('a', input)
  room.tick(.05)
}

test('the talk command names a known NPC by a small integer id', () => {
  expect(readClientMessage(JSON.stringify({ type: 'talk', npc: 3 }))).toEqual({ type: 'talk', npc: 3 })
  for (const npc of [-1, MAX_NPCS, 1.5, '2', undefined]) expect(readClientMessage(JSON.stringify({ type: 'talk', npc }))).toBeNull()
})

test('a player arriving at the dock meets the harbormaster and a fisher there', () => {
  const { messages, welcome } = joined()
  const [first] = updates(messages)
  expect(first.enter?.slice(0, 2).map(card => card.role)).toEqual(['harbormaster', 'fisher'])
  const dock = welcome.pose.position
  const [, x, y, z] = lastPose(messages, 0)
  expect(Math.hypot(x - dock[0], z - dock[2])).toBeLessThan(12)
  expect(Math.abs(y - dock[1])).toBeLessThan(2)
})

test('NPCs of an island are the same in every room of it', () => {
  const cards = () => updates(joined().messages)[0].enter
  expect(cards()).toEqual(cards())
})

test('talking needs a known NPC within reach and opens a dialogue with a greeting', () => {
  const { room, messages } = joined()
  const [, x, y, z] = lastPose(messages, 0)
  room.command('a', { type: 'talk', npc: 0 })
  expect(messages.some(message => message.type === 'npc-dialogue')).toBe(false)
  expect(messages.at(-1)).toMatchObject({ type: 'notice' })
  room.command('a', { type: 'talk', npc: MAX_NPCS - 1 })
  walkTo(room, [x + 1.2, y, z])
  room.command('a', { type: 'talk', npc: 0 })
  const lines = messages.filter(message => message.type === 'npc-dialogue')
  expect(lines).toHaveLength(1)
  expect(lines[0]).toMatchObject({ npc: 0, text: expect.stringContaining(updates(messages)[0].enter![0].name), options: [{ kind: 'chat' }, expect.objectContaining({ kind: 'book', page: 0 })] })
  room.command('a', { type: 'npc-ask', npc: 0, topic: 'chat' })
  expect(messages.filter(message => message.type === 'npc-dialogue')).toHaveLength(2)
})

test('an NPC turns to face a player who talks to it', () => {
  const { room, messages } = joined()
  const [, x, y, z] = lastPose(messages, 1)
  walkTo(room, [x, y, z + 2])
  for (let tick = 0; tick < 6; tick++) room.tick(.05)
  const [, nx, , nz, yaw, walking] = lastPose(messages, 1)
  expect(walking).toBe(0)
  expect(-Math.cos(yaw) * (z + 2 - nz) - Math.sin(yaw) * (x - nx)).toBeGreaterThan(0)
})
