import { setImmediate } from 'node:timers/promises'
import { expect, test } from 'vitest'
import { Room } from '../server/room'
import { readClientMessage } from '../src/multiplayer/protocol'
import type { Input, ServerMessage } from '../src/multiplayer/protocol'
import { Block, Item } from '../src/world/blocks'
import { GENERATOR_VERSION, MIN_Y, cellIndex, chunkOf } from '../src/world/grid'
import { packBlockDelta } from '../src/world/voxel-delta'
import { leafLitter, seedForLeaves } from '../src/world/tree-seeds'
import { World } from '../src/world/world'
import { FALLING_WATER, WATER_STRENGTH, flowingWater } from '../src/world/water-level'

const code = 'A234567'
const position: Input['pose'] = { position: [.5, 80, .5], yaw: 0, pitch: 0 }
const floor = [-2, -3].flatMap(z => Array.from({ length: 80 }, (_, index) => cellIndex(0, index + 1, z) * 16 + Block.Stone))

test('a cold alpine room shares its plan across joins and yields to the server loop', async () => {
  const room = new Room({
    code, seed: 'GB3Z4US~reich', biome: 'alpen', generator: GENERATOR_VERSION,
    width: 10000, depth: 10000, shape: 'archipelago', time: 78, deltas: [], fires: [],
  })
  const ready = room.prepareArrival()
  expect(room.prepareArrival()).toBe(ready)
  await setImmediate()
  expect(room.preparing).toBe(true)
  await ready
  expect(room.preparing).toBe(false)
  const welcome = room.join('one', { name: 'Frank', avatar: 'runa' }, () => {})
  expect(welcome.metro?.lines.length).toBeGreaterThan(0)
}, 60_000)

test('two peers share one authoritative edit and a stale target cannot place a second block', () => {
  const room = new Room({
    code, seed: 'Morgenbucht', generator: GENERATOR_VERSION, time: 78,
    deltas: [...floor, cellIndex(0, 81, -3) * 16 + Block.Stone], fires: [],
  })
  const messages: ServerMessage[] = []
  room.join('one', { name: 'Frank', avatar: 'runa' }, () => {})
  room.join('two', { name: 'Mira', avatar: 'mira' }, message => messages.push(message))
  const input: Input = { type: 'input', pose: position, place: true, mine: false, force: false,
    item: Block.Boards, motion: 'Idle', target: [0, 81, -3] }
  room.input('one', input)
  room.input('two', input)
  room.tick(.05)
  expect(messages.filter(message => message.type === 'block')).toEqual([
    { type: 'block', kind: 'edit', cell: [0, 81, -2], block: Block.Boards },
  ])
  const restored = new Room(room.snapshot())
  const welcome = restored.join('three', { name: 'Taro', avatar: 'taro' }, () => {})
  expect(welcome.deltas).toContain(cellIndex(0, 81, -2) * 16 + Block.Boards)
})

test('a remote air edit received before its column streams in keeps the block removed', () => {
  const world = new World('client', 'Kiesel')
  const y = world.terrain.surface(-1, 0)
  world.applyRemote(-1, y, 0, Block.Air)
  const generation = world.request(-1, 0)
  world.acceptData(-1, 0, generation.revision, world.terrain.generate(-1, 0))
  expect(world.read(-1, y, 0)).toBe(Block.Air)
})

test('the server keeps a block out of a second player’s body', () => {
  const room = new Room({
    code, seed: 'Morgenbucht', generator: GENERATOR_VERSION, time: 78,
    deltas: [...floor, cellIndex(0, 81, -3) * 16 + Block.Stone], fires: [],
  })
  const replies: ServerMessage[] = []
  room.join('one', { name: 'Frank', avatar: 'runa' }, message => replies.push(message))
  room.join('two', { name: 'Mira', avatar: 'mira' }, () => {})
  const input: Input = { type: 'input', pose: position, place: true, mine: false, force: false,
    item: Block.Boards, motion: 'Idle', target: [0, 81, -3] }
  room.input('one', input)
  room.input('two', { ...input, pose: { ...position, position: [.5, 81, -1.65] }, place: false })
  room.tick(.05)
  expect(replies).toContainEqual({ type: 'notice', message: 'Jemand steht im Bauplatz.' })
  expect(replies.some(message => message.type === 'block')).toBe(false)
})

test('a player can light a shared block and the server broadcasts the burnt cell', () => {
  const room = new Room({
    code, seed: 'Morgenbucht', generator: GENERATOR_VERSION, time: 78,
    deltas: [...floor, cellIndex(0, 81, -3) * 16 + Block.Boards], fires: [],
  })
  const replies: ServerMessage[] = []
  room.join('one', { name: 'Frank', avatar: 'runa' }, () => {})
  room.join('two', { name: 'Mira', avatar: 'mira' }, message => replies.push(message))
  room.input('one', { type: 'input', pose: position, place: true, mine: false, force: false,
    item: Item.Firestarter, motion: 'Idle', target: [0, 81, -3] })
  room.tick(.05)
  expect(replies).toContainEqual({
    type: 'fire', fires: [[cellIndex(0, 81, -3), Block.Boards, 20]], ignition: [0, 81, -3],
  })
  for (let tick = 0; tick < 22; tick++) room.tick(.5)
  expect(replies).toContainEqual({ type: 'block', kind: 'edit', cell: [0, 81, -3], block: Block.Air })
})

test('the multiplayer protocol rejects forged items, positions and room codes', () => {
  expect(readClientMessage('[]')).toBeNull()
  expect(readClientMessage('{"type":"join","name":"Mira","avatar":"mira","code":"../bad"}')).toBeNull()
  const input: Input = { type: 'input', pose: position, place: true, mine: false, force: false,
    item: Block.Boards, motion: 'Idle', target: [0, 81, -3] }
  expect(readClientMessage(JSON.stringify(input))).toEqual(input)
  expect(readClientMessage(JSON.stringify({ ...input, item: 0xffff }))).toBeNull()
  expect(readClientMessage(JSON.stringify({ ...input, pose: { ...position, position: [0, MIN_Y - 1, 0] } }))).toBeNull()
  expect(readClientMessage(JSON.stringify({ ...input, pose: { ...position, position: [0, -1, 0] }, target: [0, -2, -3] })))
    .toMatchObject({ pose: { position: [0, -1, 0] }, target: [0, -2, -3] })
})

test('survival rooms broadcast a valid glider pose and clear it after landing', () => {
  const room = new Room({ code, seed: 'Morgenbucht', generator: GENERATOR_VERSION, time: 78, mode: 'collect', deltas: [], fires: [] })
  const messages: ServerMessage[] = []
  room.join('one', { name: 'Frank', avatar: 'runa' }, () => {}, 'a'.repeat(64))
  room.join('two', { name: 'Mira', avatar: 'mira' }, message => messages.push(message), 'b'.repeat(64))
  const glide = { yaw: -.8, pitch: -.18, bank: .24 }
  const input: Input = { type: 'input', pose: position, glide, motion: 'Jump', slot: 0,
    place: false, mine: false, force: false, item: Block.Air, target: null }
  const decoded = readClientMessage(JSON.stringify(input))
  expect(decoded).toEqual(input)
  expect(readClientMessage(JSON.stringify({ ...input, glide: { ...glide, bank: 1 } }))).toBeNull()
  expect(readClientMessage(JSON.stringify({ ...input, motion: 'Fly' }))).toBeNull()
  const state = () => messages.filter(message => message.type === 'state').at(-1)?.peers.find(peer => peer.id === 'one')
  room.input('one', input)
  room.tick(.1)
  expect(state()?.glide).toEqual(glide)
  room.input('one', { ...input, motion: 'Idle', glide: undefined })
  room.tick(.1)
  expect(state()?.glide).toBeUndefined()
})

/** A cell beside the dock, where players start and the room keeps the island loaded. */
function besideDock(seed: string) {
  const [x, , z] = new World(code, seed, [], GENERATOR_VERSION).dock.position.map(Math.floor)
  return [x, z] as const
}

test('room physics broadcasts falling blocks and water levels to all peers and keeps them for late joiners', () => {
  const height = 84
  const [bx, bz] = besideDock('Morgenbucht')
  const room = new Room({
    code, seed: 'Morgenbucht', generator: GENERATOR_VERSION, time: 78,
    deltas: [packBlockDelta(cellIndex(bx + 2, height, bz), Block.Log), packBlockDelta(cellIndex(bx, height, bz), Block.Water),
      packBlockDelta(cellIndex(bx + 4, height, bz), Block.PalmLeaves)], fires: [],
  })
  const host: ServerMessage[] = []
  const guest: ServerMessage[] = []
  room.join('one', { name: 'Frank', avatar: 'runa' }, message => host.push(message))
  room.join('two', { name: 'Mira', avatar: 'mira' }, message => guest.push(message))
  room.tick(.1)
  for (const messages of [host, guest]) {
    expect(messages).toContainEqual({ type: 'block', kind: 'gravity', cell: [bx + 2, height - 1, bz], block: Block.Log })
    expect(messages.some(message => message.type === 'block' && message.kind === 'gravity' && message.cell[0] === bx + 4 && message.cell[1] === height - 1 &&
      leafLitter.get(message.block)?.seed.leaves === Block.PalmLeaves)).toBe(true)
    expect(messages).toContainEqual(expect.objectContaining({
      type: 'water', changes: expect.arrayContaining([[bx, height - 1, bz, FALLING_WATER], [bx, height, bz, Block.Air]]),
    }))
  }
  const welcome = room.join('three', { name: 'Taro', avatar: 'taro' }, () => {})
  const replica = new World('replica', welcome.seed, welcome.deltas, welcome.generator, false)
  for (const cx of new Set([chunkOf(bx), chunkOf(bx + 4)])) {
    replica.acceptData(cx, chunkOf(bz), replica.request(cx, chunkOf(bz)).revision, replica.terrain.generate(cx, chunkOf(bz)))
  }
  expect(replica.read(bx + 2, height - 1, bz)).toBe(Block.Log)
  expect(leafLitter.get(replica.read(bx + 4, height - 1, bz))?.seed.leaves).toBe(Block.PalmLeaves)
  expect(replica.voxelAt(bx, height - 1, bz)).toBe(FALLING_WATER)
  expect(replica.voxelAt(bx, height, bz)).toBe(Block.Air)
})

test('a connected peer receives the water moved into the cell vacated by floating ice', () => {
  const y = 84
  const [x, z] = besideDock('Morgenbucht')
  const basin = [[x - 1, z], [x + 1, z], [x, z - 1], [x, z + 1], [x, z]].flatMap(([bx, bz]) =>
    Array.from({ length: bx === x && bz === z ? y - 1 : y }, (_, i) => packBlockDelta(cellIndex(bx, i + 1, bz), Block.Stone)))
  const room = new Room({ code, seed: 'Morgenbucht', generator: GENERATOR_VERSION, time: 78, fires: [],
    deltas: [...basin, packBlockDelta(cellIndex(x, y, z), Block.Ice), packBlockDelta(cellIndex(x, y + 1, z), Block.Water)] })
  const messages: ServerMessage[] = []
  room.join('one', { name: 'Frank', avatar: 'runa' }, message => messages.push(message))
  room.tick(.1)

  expect(messages).toContainEqual({ type: 'block', kind: 'gravity', cell: [x, y, z], block: Block.Air })
  expect(messages).toContainEqual({ type: 'block', kind: 'gravity', cell: [x, y + 1, z], block: Block.Ice })
  expect(messages).toContainEqual({ type: 'water', changes: expect.arrayContaining([[x, y, z, flowingWater(WATER_STRENGTH)]]) })
})

test('walking over shared leaf litter updates the collecting player and removes the sprite for everyone', () => {
  const seed = 'temperate:Samenfund'
  const species = seedForLeaves(Block.Leaves, 'temperate')!
  const terrain = new World('measure', seed).terrain
  const x = 8, z = 9, y = terrain.surface(x, z) + 1
  const room = new Room({ code, seed, generator: GENERATOR_VERSION, time: 78, mode: 'collect', fires: [],
    deltas: [packBlockDelta(cellIndex(x, y, z), species.litter + 1), packBlockDelta(cellIndex(x, y + 1, z), Block.Air)] })
  const host: ServerMessage[] = [], guest: ServerMessage[] = []
  const account = '1'.repeat(64)
  room.join('one', { name: 'Frank', avatar: 'runa' }, message => host.push(message), account)
  room.join('two', { name: 'Mira', avatar: 'mira' }, message => guest.push(message), '2'.repeat(64))
  room.input('one', { type: 'input', pose: { position: [x + .5, y, z + .5], yaw: 0, pitch: 0 }, motion: 'Walk',
    item: Block.Air, slot: 0, mine: false, place: false, force: false, target: null })
  room.tick(.1)
  room.tick(.1)
  expect(guest).toContainEqual({ type: 'block', kind: 'pickup', cell: [x, y, z], block: Block.Air })
  expect(host).toContainEqual(expect.objectContaining({ type: 'player', player: { inventory: expect.arrayContaining([
    { id: species.id, count: 1 }, { id: Block.Leaves, count: 1 },
  ]), offshore: expect.anything(), satiation: expect.any(Number) } }))
  expect(room.snapshot().players?.[account]?.inventory.filter(item => item?.id === species.id)).toEqual([{ id: species.id, count: 1 }])
})
