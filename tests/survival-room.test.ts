import { expect, test } from 'vitest'
import { Room } from '../server/room'
import { recipes } from '../src/game/crafting'
import { readClientMessage } from '../src/multiplayer/protocol'
import type { Input, ServerMessage } from '../src/multiplayer/protocol'
import { INVENTORY_SIZE } from '../src/game/inventory'
import { Block, Item } from '../src/world/blocks'
import { GENERATOR_VERSION, cellIndex } from '../src/world/grid'
import { packBlockDelta } from '../src/world/voxel-delta'
import { woods, woodVariant } from '../src/world/wood-species'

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
    deltas: [...floor, packBlockDelta(cellIndex(...target), block)], fires: [] })
}

test('shared chests checkpoint both inventories and accept transfers only from the current viewer', () => {
  const record = fixture(Block.Chest).snapshot()
  record.players = { [owner]: { inventory: [{ id: Block.Stone, count: 12 }, ...Array(INVENTORY_SIZE - 1).fill(null)],
    offshore: { health: 100, exposure: 0 } } }
  const room = new Room(record)
  const alice: ServerMessage[] = []
  const bob: ServerMessage[] = []
  expect(room.join('a', frank, message => alice.push(message), owner)).not.toHaveProperty('chests')
  room.join('b', mira, message => bob.push(message), partner)
  const open = (id: string) => {
    room.input(id, { ...input, place: true, interact: true })
    room.tick(.05)
  }
  open('a')
  expect(alice.find(message => message.type === 'chest' && message.open)).toMatchObject({ chest: { cell: target } })
  open('b')
  expect(bob).toContainEqual({ type: 'notice', message: 'Die Kiste wird gerade benutzt.' })
  room.command('a', { type: 'chest-move', from: 0, to: INVENTORY_SIZE })
  room.command('b', { type: 'stop' })
  room.command('b', { type: 'chest-move', from: INVENTORY_SIZE, to: 0 })
  const saved = room.snapshot()
  expect(saved.players?.[owner].inventory[0]).toBeNull()
  expect(saved.players?.[partner]).toBeUndefined()
  expect(saved.chests?.[0][1][0]).toEqual({ id: Block.Stone, count: 12 })

  room.command('a', { type: 'chest-close' })
  room.command('b', { type: 'resume' })
  for (let tick = 0; tick < 5; tick++) room.tick(.05)
  open('b')
  expect(bob.find(message => message.type === 'chest' && message.open)).toMatchObject({
    chest: { cell: target, slots: expect.arrayContaining([{ id: Block.Stone, count: 12 }]) },
  })
  const restored = new Room(saved)
  const recovered: ServerMessage[] = []
  restored.join('b', mira, message => recovered.push(message), partner)
  restored.input('b', { ...input, place: true, interact: true })
  restored.tick(.05)
  restored.command('b', { type: 'chest-move', from: INVENTORY_SIZE, to: 0 })
  expect(restored.snapshot().players?.[partner].inventory[0]).toEqual({ id: Block.Stone, count: 12 })
  expect(restored.snapshot().chests).toEqual([])
  expect(recovered.find(message => message.type === 'chest' && message.open)).toBeDefined()
})

test('new block IDs and chest commands get the same network validation as earlier inventory actions', () => {
  expect(readClientMessage(JSON.stringify({ ...input, item: Block.Chest, interact: true }))).not.toBeNull()
  expect(readClientMessage(JSON.stringify({ type: 'chest-move', from: INVENTORY_SIZE * 2, to: 0 }))).toBeNull()
  expect(readClientMessage(JSON.stringify({ type: 'chest-fill', slot: 0, id: Block.Water }))).toBeNull()
  expect(readClientMessage(JSON.stringify({ type: 'chest-fill', slot: 0, id: Block.QuartzPillar }))).not.toBeNull()
})

test('the server crafts and saves a high-index wood recipe at a matching workshop', () => {
  const wood = woods[8]
  const bench = woodVariant(Block.Bench, wood)
  const pickaxe = woodVariant(Item.WoodPick, wood)
  const recipe = recipes.findIndex(entry => entry.result.id === pickaxe)
  const command = { type: 'craft', recipe, amount: 1 } as const
  expect(recipe).toBeGreaterThan(255)
  expect(readClientMessage(JSON.stringify(command))).toEqual(command)
  expect(readClientMessage(JSON.stringify({ ...command, recipe: recipes.length }))).toBeNull()

  const record = fixture(bench).snapshot()
  record.players = { [owner]: {
    inventory: [{ id: wood.boards, count: 3 }, { id: wood.rod, count: 2 }, ...Array(INVENTORY_SIZE - 2).fill(null)],
    offshore: { health: 100, exposure: 0 },
  } }
  const room = new Room(record)
  room.join('a', frank, () => {}, owner)
  room.command('a', command)
  expect(room.snapshot().players?.[owner].inventory).toEqual(record.players[owner].inventory)
  room.input('a', { ...input, place: true, interact: true })
  room.tick(.05)
  room.command('a', command)
  const saved = room.snapshot()
  expect(saved.deltas).toContain(packBlockDelta(cellIndex(...target), bench))
  const restored = new Room(saved).join('b', frank, () => {}, owner)
  expect(restored.player?.inventory.filter(Boolean)).toEqual([{ id: pickaxe, count: 1 }])
})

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
    message.kind === 'edit' && message.cell.join() === target.join())).toHaveLength(1)
  room.command('a', { type: 'stop' })
  room.command('a', { type: 'craft', recipe: 0, amount: 1 })
  room.command('b', { type: 'stop' })
  room.command('b', { type: 'craft', recipe: 0, amount: 1 })
  const restored = new Room(room.snapshot())
  const recovered = restored.join('c', frank, () => {}, owner)
  expect(recovered.player?.inventory[0]).toEqual({ id: Block.Boards, count: 4 })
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
  expect(messages).toContainEqual({ type: 'station', cell: target })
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
  expect(messages).toContainEqual({ type: 'block', kind: 'edit', cell: [0, 81, -2], block: Block.Boards })
  expect(room.snapshot().players?.[owner].inventory[0]).toEqual({ id: Block.Boards, count: 1 })
  room.command('a', { type: 'stop' })
  room.command('a', { type: 'move', from: 0, to: 9 })
  room.command('a', { type: 'resume' })
  expect(room.snapshot().players?.[owner].inventory[9]).toEqual({ id: Block.Boards, count: 1 })
})

test('one coal heats a specific furnace for smelting, baking and roasting across a reload', () => {
  const record = fixture(Block.Furnace).snapshot()
  record.players = { [owner]: { inventory: [
    { id: Block.IronOre, count: 7 }, { id: Block.Coal, count: 1 }, { id: Item.WindgrainFlour, count: 2 },
    { id: Item.Saltbeans, count: 1 }, ...Array(INVENTORY_SIZE - 4).fill(null),
  ], offshore: { health: 100, exposure: 0 } } }
  const room = new Room(record)
  const messages: ServerMessage[] = []
  room.join('a', frank, reply => messages.push(reply), owner)
  const smelt = recipes.findIndex(recipe => recipe.result.id === Item.IronIngot)
  const bake = recipes.findIndex(recipe => recipe.result.id === Block.WindgrainLoaf)
  const roast = recipes.findIndex(recipe => recipe.result.id === Item.RoastedSaltbeans)
  const light = { type: 'furnace-light' } as const
  const open = (room: Room, player = 'a') => {
    room.input(player, { ...input, place: true, interact: true })
    room.tick(.05)
  }
  expect(readClientMessage(JSON.stringify(light))).toEqual(light)
  room.command('a', { type: 'stop' })
  room.command('a', light)
  room.command('a', { type: 'craft', recipe: smelt, amount: 1 })
  expect(messages).toContainEqual({ type: 'notice', message: 'Ein benutzter Schmelzofen ist erforderlich.' })
  expect(room.snapshot().players?.[owner].inventory).toEqual(record.players[owner].inventory)
  room.command('a', { type: 'resume' })
  open(room)
  room.command('a', { type: 'craft', recipe: smelt, amount: 1 })
  expect(messages).toContainEqual({ type: 'notice', message: 'Der Ofen ist kalt. Heize ihn mit Kohle an.' })
  const shared: ServerMessage[] = []
  room.join('b', mira, reply => shared.push(reply), partner)
  open(room, 'b')
  room.command('a', light)
  expect(shared).toContainEqual(expect.objectContaining({ type: 'player', station: target, heat: 8 }))
  room.command('a', { type: 'craft', recipe: smelt, amount: 9 })
  expect(room.snapshot().furnaces).toEqual([[cellIndex(...target), 8]])
  room.command('a', { type: 'craft', recipe: smelt, amount: 6 })
  expect(shared).toContainEqual(expect.objectContaining({ type: 'player', station: target, heat: 2 }))

  const restored = new Room(room.snapshot())
  const after: ServerMessage[] = []
  restored.join('a', frank, reply => after.push(reply), owner)
  open(restored)
  expect(after).toContainEqual({ type: 'station', cell: target, heat: 2 })
  restored.command('a', { type: 'craft', recipe: bake, amount: 1 })
  restored.command('a', { type: 'craft', recipe: roast, amount: 1 })
  restored.command('a', { type: 'craft', recipe: smelt, amount: 1 })
  expect(after).toContainEqual({ type: 'notice', message: 'Der Ofen ist kalt. Heize ihn mit Kohle an.' })
  expect(restored.snapshot().players?.[owner].inventory.filter(Boolean)).toEqual(expect.arrayContaining([
    { id: Block.IronOre, count: 1 }, { id: Item.IronIngot, count: 6 }, { id: Block.WindgrainLoaf, count: 1 },
    { id: Item.RoastedSaltbeans, count: 1 },
  ]))
  expect(restored.snapshot().players?.[owner].inventory.filter(Boolean)).toHaveLength(4)
})

test('holding to mine expires after an interrupted connection and offshore death keeps the player’s items', () => {
  const saved = fixture().snapshot()
  saved.players = { [owner]: { inventory: [
    { id: Block.Boards, count: 1 }, ...Array(INVENTORY_SIZE - 1).fill(null),
  ], offshore: { health: 1, exposure: 4 } } }
  const room = new Room(saved)
  const messages: ServerMessage[] = []
  room.join('a', frank, reply => messages.push(reply), owner)
  room.input('a', { ...input, mine: true, held: true })
  for (let tick = 0; tick < 20; tick++) room.tick(.05)
  expect(messages.some(message => message.type === 'block' && message.kind === 'edit')).toBe(false)
  // Start the offshore check from the saved health before land recovery.
  const offshore = new Room(saved)
  offshore.join('a', frank, reply => messages.push(reply), owner)
  offshore.input('a', { ...input, pose: { ...pose, position: [1100, 28, 0] }, target: null })
  for (let tick = 0; tick < 5; tick++) offshore.tick(.05)
  expect(messages).toContainEqual(expect.objectContaining({ type: 'return', cause: 'sea' }))
  expect(offshore.snapshot().players?.[owner]).toMatchObject({ offshore: { health: 100, exposure: 0 },
    inventory: [{ id: Block.Boards, count: 1 }, ...Array(INVENTORY_SIZE - 1).fill(null)] })
})
