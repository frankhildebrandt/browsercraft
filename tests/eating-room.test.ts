import { expect, test } from 'vitest'
import { Room } from '../server/room'
import { decodeRoom } from '../server/room-record'
import { INVENTORY_SIZE } from '../src/game/inventory'
import type { Slots } from '../src/game/inventory'
import { MAX_SATIATION } from '../src/game/food/satiation'
import { MEAL_SECONDS, SATED_NOTICE } from '../src/game/food/meal'
import { readClientMessage } from '../src/multiplayer/protocol'
import type { Input, RoomRecord, ServerMessage, StoredPlayer } from '../src/multiplayer/protocol'
import { Block } from '../src/world/block-ids'
import { foods } from '../src/world/foods'
import { GENERATOR_VERSION } from '../src/world/grid'

const account = 'a'.repeat(64)
const runa = { name: 'Runa', avatar: 'runa' } as const
const berries = foods.find(food => food.name === 'Brombeeren')!
const nuts = foods.find(food => food.name === 'Haselnüsse')!
const pose = { position: [.5, 80, .5] as [number, number, number], yaw: 0, pitch: 0 }
const eating: Input = { type: 'input', pose, target: null, item: berries.item, slot: 0, motion: 'Idle',
  mine: false, place: false, force: false, eat: true }

function backpack(...stacks: Slots): Slots {
  return [...stacks, ...Array(INVENTORY_SIZE - stacks.length).fill(null)]
}

function record(player: StoredPlayer, mode: 'collect' | 'free' = 'collect'): RoomRecord {
  return { code: 'A234567', seed: 'Kiesel', mode, generator: GENERATOR_VERSION, time: 78, deltas: [], fires: [],
    players: mode === 'collect' ? { [account]: player } : undefined }
}

function joined(player: StoredPlayer, mode: 'collect' | 'free' = 'collect') {
  const room = new Room(record(player, mode))
  const messages: ServerMessage[] = []
  room.join('a', runa, message => messages.push(message), account)
  return { room, messages }
}

function hold(room: Room, seconds: number, input: Input = eating) {
  for (let elapsed = 0; elapsed < seconds - 1e-9; elapsed += .05) {
    room.input('a', input)
    room.tick(.05)
  }
}

const hungry = (stacks: Slots, satiation = 50): StoredPlayer =>
  ({ inventory: backpack(...stacks), offshore: { health: 100, exposure: 0 }, satiation })
const stored = (room: Room) => room.snapshot().players![account]

test('holding the eat action on selected food consumes one item after the meal time and fills the stomach', () => {
  const { room, messages } = joined(hungry([{ id: berries.item, count: 3 }]))
  hold(room, MEAL_SECONDS - .1)
  expect(stored(room).inventory[0]).toEqual({ id: berries.item, count: 3 })
  hold(room, .15)
  expect(stored(room).inventory[0]).toEqual({ id: berries.item, count: 2 })
  expect(stored(room).satiation).toBeCloseTo(50 + berries.nutrition, 1)
  expect(messages).toContainEqual(expect.objectContaining({ type: 'player', cue: 'eat',
    player: expect.objectContaining({ satiation: stored(room).satiation }) }))
})

test('releasing early cancels the meal, and repeated short holds never add up', () => {
  const { room } = joined(hungry([{ id: berries.item, count: 3 }]))
  for (let attempt = 0; attempt < 4; attempt++) {
    hold(room, MEAL_SECONDS - .2)
    hold(room, .3, { ...eating, eat: false })
  }
  expect(stored(room).inventory[0]).toEqual({ id: berries.item, count: 3 })
})

test('a meal stops when the connection stops sending the eat action', () => {
  const { room } = joined(hungry([{ id: berries.item, count: 3 }]))
  room.input('a', eating)
  for (let tick = 0; tick < 40; tick++) room.tick(.05)
  expect(stored(room).inventory[0]).toEqual({ id: berries.item, count: 3 })
})

test('a sated player is refused once per hold and keeps the food', () => {
  const { room, messages } = joined(hungry([{ id: berries.item, count: 3 }], 99))
  hold(room, MEAL_SECONDS * 2)
  expect(stored(room).inventory[0]).toEqual({ id: berries.item, count: 3 })
  expect(messages.filter(message => message.type === 'notice' && message.message === SATED_NOTICE)).toHaveLength(1)
})

test('only food in the selected slot can be eaten', () => {
  const other = joined(hungry([{ id: Block.Stone, count: 3 }, { id: berries.item, count: 3 }]))
  hold(other.room, MEAL_SECONDS * 2)
  expect(stored(other.room).inventory.slice(0, 2)).toEqual([{ id: Block.Stone, count: 3 }, { id: berries.item, count: 3 }])

  const switching = joined(hungry([{ id: berries.item, count: 3 }, { id: nuts.item, count: 3 }]))
  hold(switching.room, MEAL_SECONDS * .6)
  hold(switching.room, MEAL_SECONDS * .6, { ...eating, slot: 1, item: nuts.item })
  expect(stored(switching.room).inventory.slice(0, 2)).toEqual([{ id: berries.item, count: 3 }, { id: nuts.item, count: 3 }])
})

test('free building has no hunger and no meals', () => {
  const { room, messages } = joined(hungry([]), 'free')
  hold(room, MEAL_SECONDS * 2)
  expect(messages.some(message => message.type === 'player' && message.cue === 'eat')).toBe(false)
  expect(room.snapshot().players).toBeUndefined()
})

test('the eat flag is validated on the wire', () => {
  expect(readClientMessage(JSON.stringify(eating))).not.toBeNull()
  expect(readClientMessage(JSON.stringify({ ...eating, eat: 'yes' }))).toBeNull()
})

test('saved characters keep their satiation and older saves without it load full', () => {
  const legacy = record({ inventory: backpack(), offshore: { health: 100, exposure: 0 } })
  const decoded = decodeRoom(legacy.code, JSON.stringify({ ...legacy, format: 1 }))
  expect(decoded.recovered).toBe(false)
  expect(new Room(decoded.record).join('a', runa, () => {}, account).player?.satiation).toBe(MAX_SATIATION)

  const broken = record({ ...hungry([]), satiation: 300 })
  const repaired = decodeRoom(broken.code, JSON.stringify({ ...broken, format: 1 }))
  expect(repaired.record.players?.[account].satiation).toBe(MAX_SATIATION)

  const { room } = joined(hungry([{ id: berries.item, count: 3 }], 40))
  hold(room, MEAL_SECONDS + .1)
  const saved = stored(room).satiation!
  expect(new Room(room.snapshot()).join('a', runa, () => {}, account).player?.satiation).toBeCloseTo(saved, 6)
})
