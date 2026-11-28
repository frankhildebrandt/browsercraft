import { expect, test } from 'vitest'
import { Room } from '../server/room'
import { readClientMessage } from '../src/multiplayer/protocol'
import { GENERATOR_VERSION } from '../src/world/grid'
import { HOTBAR_SIZE, INVENTORY_SIZE, Inventory, STACK_LIMIT } from '../src/game/inventory'
import type { Slots } from '../src/game/inventory'
import { sortBackpack } from '../src/game/inventory-sort'
import { Block, Item } from '../src/world/blocks'

const backpack = (...stacks: Slots): Slots => {
  const slots = new Inventory().slots
  slots[0] = { id: Block.Log, count: 7 }
  slots[3] = { id: Item.Axe, count: 1 }
  stacks.forEach((stack, index) => { slots[HOTBAR_SIZE + index * 5] = stack })
  return slots
}

const total = (slots: Slots, id: number) => slots.reduce((sum, stack) => sum + (stack?.id === id ? stack.count : 0), 0)

test('sorting leaves the hotbar untouched', () => {
  const slots = backpack({ id: Block.Stone, count: 4 }, { id: Block.Log, count: 9 })
  const sorted = sortBackpack(slots)
  expect(sorted.slice(0, HOTBAR_SIZE)).toEqual(slots.slice(0, HOTBAR_SIZE))
  expect(sorted).toHaveLength(INVENTORY_SIZE)
})

test('sorting merges partial stacks up to the stack limit and compacts the backpack', () => {
  const sorted = sortBackpack(backpack({ id: Block.Stone, count: 30 }, { id: Block.Earth, count: 2 }, { id: Block.Stone, count: 35 }))
  expect(sorted.slice(HOTBAR_SIZE, HOTBAR_SIZE + 4)).toEqual([
    { id: Block.Earth, count: 2 }, { id: Block.Stone, count: STACK_LIMIT }, { id: Block.Stone, count: 15 }, null,
  ])
  expect(sorted.slice(HOTBAR_SIZE + 3).every(stack => stack === null)).toBe(true)
})

test('sorting orders tools before blocks before other items and keeps tools single', () => {
  const sorted = sortBackpack(backpack({ id: Item.Rod, count: 3 }, { id: Block.Sand, count: 1 }, { id: Item.WoodPick, count: 1 },
    { id: Block.Earth, count: 1 }, { id: Item.WoodPick, count: 1 }))
  expect(sorted.slice(HOTBAR_SIZE, HOTBAR_SIZE + 5)).toEqual([
    { id: Item.WoodPick, count: 1 }, { id: Item.WoodPick, count: 1 },
    { id: Block.Earth, count: 1 }, { id: Block.Sand, count: 1 }, { id: Item.Rod, count: 3 },
  ])
})

test('sorting never loses or creates items and returns a fresh array', () => {
  const slots = backpack({ id: Block.Log, count: 49 }, { id: Block.Log, count: 49 }, { id: Block.Stone, count: 1 })
  const sorted = sortBackpack(slots)
  for (const id of [Block.Log, Block.Stone, Item.Axe]) expect(total(sorted, id)).toBe(total(slots, id))
  expect(sorted).not.toBe(slots)
  expect(slots[HOTBAR_SIZE]).toEqual({ id: Block.Log, count: 49 })
})

test('the server sorts the backpack only from the open inventory and confirms it to the player', () => {
  const owner = 'a'.repeat(64)
  const record = new Room({ code: 'A234567', seed: 'Kiesel', mode: 'collect', generator: GENERATOR_VERSION, time: 78, deltas: [], fires: [] }).snapshot()
  record.players = { [owner]: { inventory: backpack({ id: Block.Stone, count: 30 }, { id: Block.Stone, count: 30 }), offshore: { health: 100, exposure: 0 } } }
  const room = new Room(record)
  const messages: unknown[] = []
  room.join('a', { name: 'Frank', avatar: 'runa' }, message => messages.push(message), owner)
  expect(readClientMessage(JSON.stringify({ type: 'sort' }))).toEqual({ type: 'sort' })
  room.command('a', { type: 'sort' })
  expect(room.snapshot().players?.[owner].inventory[HOTBAR_SIZE + 5]).toEqual({ id: Block.Stone, count: 30 })
  room.command('a', { type: 'stop' })
  room.command('a', { type: 'sort' })
  const inventory = room.snapshot().players?.[owner].inventory
  expect(inventory?.slice(HOTBAR_SIZE, HOTBAR_SIZE + 2)).toEqual([{ id: Block.Stone, count: STACK_LIMIT }, { id: Block.Stone, count: 10 }])
  expect(messages).toContainEqual(expect.objectContaining({ type: 'player' }))
})
