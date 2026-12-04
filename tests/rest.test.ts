import { expect, test } from 'vitest'
import { Room } from '../server/room'
import { restEye, restSpot, type Rest } from '../src/game/rest'
import { readClientMessage } from '../src/multiplayer/protocol'
import type { Input, ServerMessage } from '../src/multiplayer/protocol'
import { Block } from '../src/world/blocks'
import { GENERATOR_VERSION, cellIndex, type Vec3 } from '../src/world/grid'
import { DAY_LENGTH } from '../src/world/night-sky'
import { packBlockDelta } from '../src/world/voxel-delta'
import { birch, woodVariant } from '../src/world/wood-species'

const NIGHT = DAY_LENGTH * .75
const foot: Vec3 = [0, 81, -3]
const head: Vec3 = [0, 81, -2]
const standing = { position: [.5, 80, .5] as Vec3, yaw: 0, pitch: 0 }
const quiet: Input = { type: 'input', pose: standing, target: foot, item: Block.Air, slot: 0, motion: 'Idle', mine: false, place: false, force: false }

/** A room at `time` with a bed on a stone pillar in reach of the spawn column, or `block` in place of its foot. */
function bedroom(time: number, block: number = Block.Bed) {
  const pillar = [-2, -3].flatMap(z => Array.from({ length: 80 }, (_, index) => packBlockDelta(cellIndex(0, index + 1, z), Block.Stone)))
  const bed = block === Block.Bed ? [packBlockDelta(cellIndex(...head), Block.Bed + 4)] : []
  return new Room({ code: 'A234567', seed: 'Kiesel', mode: 'collect', generator: GENERATOR_VERSION, time,
    deltas: [...pillar, packBlockDelta(cellIndex(...foot), block), ...bed], fires: [] })
}

function enter(room: Room, id: string) {
  const messages: ServerMessage[] = []
  room.join(id, { name: id, avatar: 'runa' }, message => messages.push(message), id.repeat(64))
  const settled = () => messages.filter(message => message.type === 'rest').at(-1)
  const state = () => messages.filter(message => message.type === 'state').at(-1)!
  const notices = () => messages.flatMap(message => message.type === 'notice' ? [message.message] : [])
  return { messages, settled, state, notices }
}

test('chairs with a back turn the sitter, stools keep the heading and both halves of a bed share one place', () => {
  const view = { yaw: 1.2, pitch: -.3 }
  expect(restSpot([4, 30, 7], Block.WoodenSeat, view)).toEqual({
    pose: { position: [4.5, 30.56, 7.5], yaw: 1.2, pitch: -.3 }, rest: { kind: 'seat', yaw: 1.2 } })
  expect(restSpot([4, 30, 7], woodVariant(Block.WickerStool, birch), view)?.rest).toEqual({ kind: 'seat', yaw: 1.2 })
  expect([0, 1, 2, 3].map(turn => restSpot([4, 30, 7], Block.WickerChair + turn, view)!.rest.yaw / (Math.PI / 2))).toEqual([0, -1, -2, -3])
  expect(restSpot([4, 30, 7], Block.WickerChair, view)!.pose.position).toEqual([4.5, 30.42, 7.5])
  expect(restSpot([4, 30, 7], Block.Stone, view)).toBeUndefined()

  const lying = restSpot(foot, Block.Bed, view)!
  expect(restSpot(head, Block.Bed + 4, view)).toEqual(lying)
  expect(lying.rest).toEqual({ kind: 'bed', yaw: 0 })
  const [x, y, z] = lying.pose.position
  expect([x, z]).toEqual([.5, expect.closeTo(-2.88)])
  expect(y).toBeGreaterThan(foot[1] + .5)
  const eye = restEye(lying.pose.position, lying.rest)
  expect(eye[2]).toBeGreaterThan(head[2])
  expect(eye[2]).toBeLessThan(head[2] + 1)
  expect(restEye([4.5, 30.42, 7.5], { kind: 'seat', yaw: 0 })[1]).toBeLessThan(30.42 + 1)
})

test('only a figure standing still may report that it rests', () => {
  const resting = { ...quiet, rest: { kind: 'seat', yaw: 0 } }
  expect(readClientMessage(JSON.stringify(resting))).toEqual(resting)
  expect(readClientMessage(JSON.stringify({ ...resting, motion: 'Walk' }))).toBeNull()
  expect(readClientMessage(JSON.stringify({ ...resting, rest: { kind: 'hammock', yaw: 0 } }))).toBeNull()
  expect(readClientMessage(JSON.stringify({ ...resting, rest: { kind: 'bed', yaw: 'north' } }))).toBeNull()
})

test('using a chair seats the figure until it moves away', () => {
  const room = bedroom(40, Block.WickerChair + 1)
  const sitter = enter(room, 'a')
  room.input('a', { ...quiet, place: true, interact: true })
  room.tick(.05)
  const rest: Rest = { kind: 'seat', yaw: -Math.PI / 2 }
  expect(sitter.settled()).toEqual({ type: 'rest', cell: foot, rest, movementRevision: 1,
    pose: { position: [.5, 81.42, -2.5], yaw: -Math.PI / 2, pitch: 0 } })
  const seated = { ...quiet, pose: sitter.settled()!.pose, rest, movementRevision: 1 }
  room.input('a', seated)
  room.tick(.05)
  expect(sitter.state().peers[0].rest).toEqual(rest)
  room.input('a', { ...seated, pose: standing })
  room.tick(.05)
  expect(sitter.state().peers[0].rest).toBeUndefined()
})

test('the night passes once everybody on the island lies in bed', () => {
  const room = bedroom(NIGHT)
  const sleeper = enter(room, 'a'), guest = enter(room, 'b')
  const use = (id: string) => {
    room.input(id, { ...quiet, target: head, place: true, interact: true })
    room.tick(.05)
  }
  use('a')
  expect(sleeper.settled()).toMatchObject({ rest: { kind: 'bed', yaw: 0 }, cell: head, movementRevision: 1 })
  expect(sleeper.notices()).toEqual(['Du legst dich schlafen. Die Nacht vergeht, sobald alle auf der Insel im Bett liegen.'])
  use('b')
  expect(guest.settled()).toBeUndefined()
  expect(guest.notices()).toEqual(['Der Platz ist besetzt.'])
  for (let tick = 0; tick < 100; tick++) room.tick(.05)
  expect(sleeper.state().time).toBeGreaterThan(NIGHT)

  room.leave('b')
  for (let tick = 0; tick < 70; tick++) room.tick(.05)
  expect(sleeper.state().time).toBeLessThan(5)
  expect(sleeper.notices().at(-1)).toBe('Guten Morgen. Die Nacht ist vorüber.')
  expect(room.snapshot().time).toBeLessThan(5)
})

test('lying down by day is only a rest', () => {
  const room = bedroom(40)
  const sleeper = enter(room, 'a')
  room.input('a', { ...quiet, target: head, place: true, interact: true })
  for (let tick = 0; tick < 100; tick++) room.tick(.05)
  expect(sleeper.notices()).toEqual(['Du ruhst dich aus. Die Nacht verschläfst du erst nach Sonnenuntergang.'])
  expect(sleeper.state().time).toBeGreaterThan(40)
  expect(sleeper.state().peers[0].rest).toEqual({ kind: 'bed', yaw: 0 })
})
