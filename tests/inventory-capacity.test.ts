import { expect, test } from 'vitest'
import { Room } from '../server/room'
import { decodeRoom } from '../server/room-record'
import { CHEST_SIZE, TRANSFER_SLOTS, chestInventory, moveChestStack } from '../src/game/chest-storage'
import { HOTBAR_SIZE, INVENTORY_SIZE, Inventory, STACK_LIMIT, validSlots } from '../src/game/inventory'
import type { Slots } from '../src/game/inventory'
import { PlayerCharacter } from '../src/game/player-character'
import { Session } from '../src/game/session'
import { readClientMessage } from '../src/multiplayer/protocol'
import { makeRecord, parseRecord } from '../src/save/save-record'
import { Block } from '../src/world/blocks'
import { GENERATOR_VERSION } from '../src/world/grid'

const LEGACY_SIZE = 24
const owner = 'a'.repeat(64)
const legacySlots = (): Slots => [{ id: Block.Stone, count: 12 }, ...Array<null>(LEGACY_SIZE - 2).fill(null), { id: Block.Log, count: 3 }]

test('the backpack holds 200 slots behind the unchanged eight-slot hotbar', () => {
  expect(INVENTORY_SIZE).toBe(200)
  expect(HOTBAR_SIZE).toBe(8)
  expect(new Inventory().slots).toHaveLength(INVENTORY_SIZE)
})

test('old 24-slot inventories are padded with empty slots without moving a stack', () => {
  const inventory = new Inventory(legacySlots())
  expect(inventory.slots).toHaveLength(INVENTORY_SIZE)
  expect(inventory.slots[0]).toEqual({ id: Block.Stone, count: 12 })
  expect(inventory.slots[LEGACY_SIZE - 1]).toEqual({ id: Block.Log, count: 3 })
  expect(inventory.slots.slice(LEGACY_SIZE).every(stack => stack === null)).toBe(true)
  const character = new PlayerCharacter()
  character.restore({ inventory: legacySlots(), offshore: { health: 100, exposure: 0 } })
  expect(character.snapshot().inventory).toHaveLength(INVENTORY_SIZE)
})

test('stored slots may be shorter but never longer than the capacity', () => {
  expect(validSlots(legacySlots())).toBe(true)
  expect(validSlots(new Inventory().slots)).toBe(true)
  expect(validSlots(Array(INVENTORY_SIZE + 1).fill(null))).toBe(false)
  expect(validSlots([{ id: Block.Stone, count: STACK_LIMIT + 1 }])).toBe(false)
  expect(validSlots(Array(CHEST_SIZE + 1).fill(null), CHEST_SIZE)).toBe(false)
})

test('pickups fill the hotbar first and then the backpack', () => {
  const inventory = new Inventory()
  expect(inventory.add(Block.Stone, 3)).toBe(true)
  expect(inventory.slots[0]).toEqual({ id: Block.Stone, count: 3 })
  const filled = new Inventory(Array.from({ length: HOTBAR_SIZE }, () => ({ id: Block.Log, count: STACK_LIMIT })))
  expect(filled.add(Block.Earth, 2)).toBe(true)
  expect(filled.slots[HOTBAR_SIZE]).toEqual({ id: Block.Earth, count: 2 })
  const full = new Inventory(Array.from({ length: INVENTORY_SIZE }, () => ({ id: Block.Log, count: STACK_LIMIT })))
  expect(full.add(Block.Earth, 1)).toBe(false)
})

test('chests keep 24 slots and transfer indices follow the larger backpack', () => {
  const chest = chestInventory()
  expect(chest.slots).toHaveLength(CHEST_SIZE)
  expect(TRANSFER_SLOTS).toBe(INVENTORY_SIZE + CHEST_SIZE)
  const pack = new Inventory()
  pack.slots[INVENTORY_SIZE - 1] = { id: Block.Stone, count: 5 }
  expect(moveChestStack(chest, pack, INVENTORY_SIZE - 1, INVENTORY_SIZE + CHEST_SIZE - 1, false)).toBe(true)
  expect(chest.slots[CHEST_SIZE - 1]).toEqual({ id: Block.Stone, count: 5 })
  expect(moveChestStack(chest, pack, INVENTORY_SIZE + CHEST_SIZE - 1, HOTBAR_SIZE, false)).toBe(true)
  expect(pack.slots[HOTBAR_SIZE]).toEqual({ id: Block.Stone, count: 5 })
  expect(readClientMessage(JSON.stringify({ type: 'chest-move', from: TRANSFER_SLOTS, to: 0 }))).toBeNull()
  expect(readClientMessage(JSON.stringify({ type: 'chest-fill', slot: CHEST_SIZE, id: Block.Stone }))).toBeNull()
  expect(readClientMessage(JSON.stringify({ type: 'move', from: INVENTORY_SIZE - 1, to: 0 }))).not.toBeNull()
  expect(readClientMessage(JSON.stringify({ type: 'move', from: INVENTORY_SIZE, to: 0 }))).toBeNull()
})

test('a local save with an old 24-slot inventory loads as a 200-slot backpack', () => {
  const session = new Session('test', 'Test', 'Kiesel', 'collect')
  const record = { ...makeRecord(session.snapshot(), 1), inventory: legacySlots() }
  const restored = new Session('test', 'Test', 'Kiesel', 'collect', parseRecord(record, 'test'))
  expect(restored.inventory.slots).toHaveLength(INVENTORY_SIZE)
  expect(restored.inventory.count(Block.Log)).toBe(3)
  expect(() => parseRecord({ ...record, inventory: Array(INVENTORY_SIZE + 1).fill(null) }, 'test')).toThrow(/beschädigt/)
})

test('a room record with old 24-slot players keeps them and joins with a 200-slot backpack', () => {
  const base = new Room({ code: 'A234567', seed: 'Kiesel', mode: 'collect', generator: GENERATOR_VERSION, time: 78, deltas: [], fires: [] })
  const record = { ...base.snapshot(), players: { [owner]: { inventory: legacySlots(), offshore: { health: 100, exposure: 0 }, revision: 3 } } }
  const decoded = decodeRoom('A234567', JSON.stringify({ ...record, format: 1 }))
  expect(decoded.recovered).toBe(false)
  const welcome = new Room(decoded.record).join('a', { name: 'Frank', avatar: 'runa' }, () => {}, owner)
  expect(welcome.player?.inventory).toHaveLength(INVENTORY_SIZE)
  expect(welcome.player?.inventory[0]).toEqual({ id: Block.Stone, count: 12 })
  const oversized = { ...record, players: { [owner]: { ...record.players[owner], inventory: Array(INVENTORY_SIZE + 1).fill(null) } } }
  expect(decodeRoom('A234567', JSON.stringify({ ...oversized, format: 1 })).recovered).toBe(true)
})
