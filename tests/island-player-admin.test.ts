import { expect, test, vi } from 'vitest'
import { Room } from '../server/room'
import { decodeRoom } from '../server/room-record'
import { Block } from '../src/world/block-ids'
import { GENERATOR_VERSION, cellIndex } from '../src/world/grid'
import { readClientMessage } from '../src/multiplayer/protocol'
import type { Input, RoomRecord, ServerMessage } from '../src/multiplayer/protocol'
import { packBlockDelta } from '../src/world/voxel-delta'

const owner = '1'.repeat(64), visitor = '2'.repeat(64)
const frank = { name: 'Frank', avatar: 'runa' } as const
const mira = { name: 'Mira', avatar: 'mira' } as const
const record: RoomRecord = {
  code: 'A234567', seed: 'Spielerverwaltung', generator: GENERATOR_VERSION, owner, time: 78, deltas: [], fires: [],
}

test('island grants persist for the account and can be revoked without changing fixed roles', () => {
  const room = new Room(record)
  const admin: ServerMessage[] = [], guest: ServerMessage[] = []
  room.join('owner', frank, message => admin.push(message), owner)
  room.join('visitor', mira, message => guest.push(message), visitor)
  const save = vi.fn<(record: RoomRecord) => void>()
  room.administer('visitor', { type: 'player-admin', target: 'owner', enabled: false }, save)
  expect(save).not.toHaveBeenCalled()
  expect(guest.at(-1)).toMatchObject({ type: 'admin-result', success: false })

  room.administer('owner', { type: 'player-admin', target: 'visitor', enabled: true }, save)
  expect(guest.at(-1)).toEqual({ type: 'admin-role', admin: true })
  const saved = save.mock.calls[0][0]
  expect(saved.administrators).toEqual([visitor])
  const decoded = decodeRoom(record.code, JSON.stringify({ ...saved, format: 1 }))
  expect(decoded.recovered).toBe(false)
  const restored = new Room(decoded.record)
  const welcome = restored.join('new-connection', mira, () => {}, visitor)
  expect(welcome.admin).toBe(true)
  expect(welcome).not.toHaveProperty('administrators')

  room.administer('visitor', { type: 'player-admin', target: 'owner', enabled: false }, save)
  expect(save).toHaveBeenCalledTimes(1)
  room.administer('owner', { type: 'player-admin', target: 'visitor', enabled: false }, save)
  expect(guest.at(-1)).toEqual({ type: 'admin-role', admin: false })
  expect(room.snapshot().administrators).toBeUndefined()
  expect(admin.at(-1)).toMatchObject({ type: 'admin-result', success: true })
})

test('teleport finds a free floor, persists the pose and drops pre-teleport movement packets', () => {
  const landingHeight = 300
  const deltas = [-1, 0, 1].flatMap(x => [-1, 0, 1].map(z => packBlockDelta(cellIndex(x, landingHeight - 1, z), Block.Stone)))
  const room = new Room({ ...record, deltas })
  const messages: ServerMessage[] = []
  room.join('owner', frank, () => {}, owner)
  const arrival = room.join('visitor', mira, message => messages.push(message), visitor, { rememberPosition: true })
  const input: Input = {
    type: 'input', pose: { ...arrival.pose, position: [.5, landingHeight, .5] }, motion: 'Idle',
    mine: false, place: false, force: false, item: Block.Stone, target: null,
  }
  room.input('owner', input)
  const bring = { type: 'player-teleport', target: 'visitor', direction: 'bring' } as const
  room.administer('owner', bring, () => {})
  const moved = messages.find(message => message.type === 'teleport')!
  expect(moved).toMatchObject({ movementRevision: 1 })
  expect(moved.pose.position[1]).toBe(landingHeight)
  expect(moved.pose.position).not.toEqual(input.pose.position)
  room.input('visitor', { ...input, pose: arrival.pose })
  expect(room.snapshot().positions?.[visitor]).toEqual(moved.pose)
  room.tick(.05)
  const state = messages.filter(message => message.type === 'state').at(-1)
  expect(state?.peers).toEqual(expect.arrayContaining([
    expect.objectContaining({ id: 'owner', adminRole: 'fixed', pose: input.pose }),
    expect.objectContaining({ id: 'visitor', pose: moved.pose }),
  ]))
  room.input('visitor', { ...input, pose: arrival.pose, movementRevision: moved.movementRevision })
  expect(room.snapshot().positions?.[visitor]).toEqual(arrival.pose)
})

test('peer commands validate their target and movement revision on the wire', () => {
  const valid = { type: 'player-teleport', target: '6bad4ba7-f2a0-4292-a65e-ad91430cf5ee', direction: 'go' }
  expect(readClientMessage(JSON.stringify(valid))).toEqual(valid)
  expect(readClientMessage(JSON.stringify({ ...valid, direction: 'anywhere' }))).toBeNull()
  expect(readClientMessage(JSON.stringify({ type: 'player-admin', target: {}, enabled: true }))).toBeNull()
  expect(readClientMessage(JSON.stringify({ type: 'player-admin', target: 'visitor', enabled: 'true' }))).toBeNull()
})
