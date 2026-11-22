import { expect, test } from 'vitest'
import { Room } from '../server/room'
import type { Input, ServerMessage } from '../src/multiplayer/protocol'
import { Block, Item } from '../src/world/blocks'
import { GENERATOR_VERSION, cellIndex } from '../src/world/grid'

const owner = 'a'.repeat(64)
const partner = 'b'.repeat(64)
const frank = { name: 'Frank', avatar: 'runa' } as const
const mira = { name: 'Mira', avatar: 'mira' } as const
const pose = { position: [.5, 80, .5] as [number, number, number], yaw: 0, pitch: 0 }
const target = [0, 81, -3] as [number, number, number]
const input: Input = { type: 'input', pose, target, item: Block.Air, slot: 0,
  motion: 'Idle', mine: false, place: false, force: false }

function fixture(block: number = Block.Log) {
  const floor = [-2, -3].flatMap(z => Array.from({ length: 80 }, (_, index) => cellIndex(0, index + 1, z) * 16 + Block.Stone))
  return new Room({ code: 'A234567', seed: 'Kiesel', mode: 'collect', generator: GENERATOR_VERSION, time: 78,
    deltas: [...floor, cellIndex(...target) * 16 + block], fires: [] })
}

test('two miners get one log total and only its owner can spend it or recover it on rejoin', () => {
  const room = fixture()
  const messages: ServerMessage[] = []
  const welcome = room.join('a', frank, reply => messages.push(reply), owner)
  expect(welcome.mode).toBe('collect')
  expect(welcome.player?.inventory.every(stack => !stack)).toBe(true)
  room.join('b', mira, () => {}, partner)
  for (let tick = 0; tick < 20; tick++) {
    room.input('a', { ...input, mine: true, held: true })
    room.input('b', { ...input, mine: true, held: true })
    room.tick(.05)
  }
  expect(messages.filter(message => message.type === 'block' && message.block === Block.Air &&
    !message.falling && message.cell.join() === target.join())).toHaveLength(1)
  room.command('a', { type: 'stop' })
  room.command('a', { type: 'craft', recipe: 0, amount: 1 })
  room.command('b', { type: 'stop' })
  room.command('b', { type: 'craft', recipe: 0, amount: 1 })
  const restored = new Room(room.snapshot())
  const recovered = restored.join('c', frank, () => {}, owner)
  expect(recovered.player?.inventory[0]).toEqual({ id: Block.Boards, count: 3 })
  expect(restored.join('d', mira, () => {}, partner).player?.inventory.every(stack => !stack)).toBe(true)
  expect(recovered).not.toHaveProperty('players')
  expect(() => restored.join('e', frank, () => {}, owner)).toThrow(/bereits/)
})

test('manufacturing a pickaxe requires using a real workshop and the server decides what is equipped', () => {
  const room = fixture(Block.Bench)
  const saved = room.snapshot()
  saved.players = { [owner]: { inventory: [
    { id: Block.Boards, count: 3 }, { id: Item.Rod, count: 2 }, ...Array(22).fill(null),
  ], offshore: { health: 100, exposure: 0 } } }
  const restored = new Room(saved)
  const messages: ServerMessage[] = []
  restored.join('a', frank, reply => messages.push(reply), owner)
  restored.command('a', { type: 'stop' })
  restored.command('a', { type: 'craft', recipe: 3, amount: 1 })
  expect(messages).toContainEqual({ type: 'notice', message: 'Eine benutzte Werkbank ist erforderlich.' })
  restored.command('a', { type: 'resume' })
  restored.input('a', { ...input, item: Item.StonePick, place: true })
  restored.tick(.05)
  expect(messages).toContainEqual({ type: 'bench', cell: target })
  restored.command('a', { type: 'craft', recipe: 3, amount: 1 })
  expect(restored.snapshot().players?.[owner].inventory).toContainEqual({ id: Item.WoodPick, count: 1 })
})

test('Survival placement consumes one item and leaving the menu does not clear the personal inventory', () => {
  const record = fixture(Block.Stone).snapshot()
  record.players = { [owner]: { inventory: [
    { id: Block.Boards, count: 2 }, ...Array(23).fill(null),
  ], offshore: { health: 100, exposure: 0 } } }
  const room = new Room(record)
  const messages: ServerMessage[] = []
  room.join('a', frank, reply => messages.push(reply), owner)
  room.input('a', { ...input, item: Block.Log, place: true })
  room.tick(.05)
  expect(messages).toContainEqual({ type: 'block', cell: [0, 81, -2], block: Block.Boards })
  expect(room.snapshot().players?.[owner].inventory[0]).toEqual({ id: Block.Boards, count: 1 })
  room.command('a', { type: 'stop' })
  room.command('a', { type: 'move', from: 0, to: 9 })
  room.command('a', { type: 'resume' })
  expect(room.snapshot().players?.[owner].inventory[9]).toEqual({ id: Block.Boards, count: 1 })
})

test('holding to mine expires after an interrupted connection and offshore death keeps the player’s items', () => {
  const saved = fixture().snapshot()
  saved.players = { [owner]: { inventory: [
    { id: Block.Boards, count: 1 }, ...Array(23).fill(null),
  ], offshore: { health: 1, exposure: 4 } } }
  const room = new Room(saved)
  const messages: ServerMessage[] = []
  room.join('a', frank, reply => messages.push(reply), owner)
  room.input('a', { ...input, mine: true, held: true })
  for (let tick = 0; tick < 20; tick++) room.tick(.05)
  expect(messages.some(message => message.type === 'block' && !message.falling)).toBe(false)
  // Start the offshore check from the saved health before land recovery.
  const offshore = new Room(saved)
  offshore.join('a', frank, reply => messages.push(reply), owner)
  offshore.input('a', { ...input, pose: { ...pose, position: [140, 28, 0] }, target: null })
  for (let tick = 0; tick < 5; tick++) offshore.tick(.05)
  expect(messages).toContainEqual(expect.objectContaining({ type: 'return', drowned: true }))
  expect(offshore.snapshot().players?.[owner]).toMatchObject({ offshore: { health: 100, exposure: 0 },
    inventory: [{ id: Block.Boards, count: 1 }, ...Array(23).fill(null)] })
})
