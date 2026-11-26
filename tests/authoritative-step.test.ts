import { expect, test } from 'vitest'
import { Room } from '../server/room'
import { INVENTORY_SIZE } from '../src/game/inventory'
import { SIMULATION_STEP } from '../src/game/island-simulation'
import { OFFSHORE_GRACE } from '../src/game/offshore'
import type { Pose } from '../src/game/player'
import { stepPlayer } from '../src/game/player-step'
import { Session } from '../src/game/session'
import type { RoomRecord, ServerMessage } from '../src/multiplayer/protocol'
import { Block } from '../src/world/block-ids'
import { AREA, GENERATOR_VERSION, SIZE, cellIndex } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import { DAY_LENGTH } from '../src/world/night-sky'
import { seedForLeaves } from '../src/world/tree-seeds'
import { packBlockDelta } from '../src/world/voxel-delta'

const firstAccount = 'a'.repeat(64)
const secondAccount = 'b'.repeat(64)
const runa = { name: 'Runa', avatar: 'runa' } as const
const mira = { name: 'Mira', avatar: 'mira' } as const
const tree = seedForLeaves(Block.MapleLeaves, 'temperate')!

function roomRecord(): RoomRecord {
  return { code: 'A234567', generator: GENERATOR_VERSION, seed: 'Kiesel', mode: 'collect', fires: [], deltas: [],
    time: DAY_LENGTH - .025, weatherTime: 611, windTravel: [2, 3] }
}

test('the local island advances and saves its clock on island steps', () => {
  const session = new Session('local', 'Küste', 'Kiesel', 'collect')
  session.time = DAY_LENGTH - .01
  session.weatherTime = 611
  session.windTravel = [2, 3]
  for (let tick = 0; tick < 3; tick++) session.island.advance(SIMULATION_STEP, () => false)

  const saved = session.snapshot()
  expect(saved.time).toBeCloseTo(.0025, 9)
  expect(saved.weatherTime).toBeCloseTo(611.05)
  expect(saved.windTravel).not.toEqual([2, 3])
})

test('two players on the same island can claim a leaf bundle only once', () => {
  const first = new Session('shared', 'Küste', 'Kiesel', 'collect')
  const second = new Session('shared', 'Küste', 'Kiesel', 'collect', undefined, first.island)
  const { world } = first
  const grass = new Uint16Array(AREA * SIZE)
  grass.fill(Block.Earth, AREA, 2 * AREA)
  world.acceptData(0, 0, world.request(0, 0).revision, grass)
  const pose: Pose = { position: [6.5, 2, 6.5], yaw: 0, pitch: 0 }
  first.player.teleport(pose)
  second.player.teleport(pose)
  expect(world.set(6, 2, 6, tree.litter + 1)).toBe(true)

  stepPlayer(first, SIMULATION_STEP)
  stepPlayer(second, SIMULATION_STEP)

  expect(world.read(6, 2, 6)).toBe(Block.Air)
  expect(first.inventory.slots.filter(Boolean)).toEqual([{ id: tree.leaves, count: 1 }, { id: tree.id, count: 1 }])
  expect(second.inventory.slots.filter(Boolean)).toEqual([])
})

test('two online players receive one leaf pickup from three blocks away and share the local island clock rate', () => {
  const record = roomRecord()
  const cell: Vec3 = [6, 81, 6]
  const pose: Pose = { position: [9.5, 81, 6.5], yaw: 0, pitch: 0 }
  const bundleDelta = packBlockDelta(cellIndex(...cell), tree.litter + 1)
  const footing = [6, 9].flatMap(x =>
    Array.from({ length: 80 }, (_, index) => packBlockDelta(cellIndex(x, index + 1, 6), Block.Stone)))
  const clearance = [6, 7, 8, 9].flatMap(x => [81, 82].map(y => packBlockDelta(cellIndex(x, y, 6), Block.Air)))
  record.deltas = [...footing, ...clearance, bundleDelta]
  const room = new Room(record)
  room.tick(.05)
  expect(room.snapshot().weatherTime).toBe(record.weatherTime)

  const first: ServerMessage[] = [], second: ServerMessage[] = []
  expect(room.join('a', runa, message => first.push(message), firstAccount, { resume: pose }).pose).toEqual(pose)
  expect(room.join('b', mira, message => second.push(message), secondAccount, { resume: pose }).pose).toEqual(pose)
  room.tick(.05)
  expect(room.snapshot().players).toEqual({})
  expect(room.snapshot().deltas).toContain(bundleDelta)

  room.command('a', { type: 'resume' })
  room.command('b', { type: 'resume' })
  for (let tick = 0; tick < 7; tick++) room.tick(.05)
  const saved = room.snapshot()
  const packs = Object.values(saved.players ?? {}).flatMap(player => player.inventory.filter(Boolean))
  expect(packs).toEqual([{ id: tree.leaves, count: 1 }, { id: tree.id, count: 1 }])
  const isPickup = (message: ServerMessage) => message.type === 'block' && message.kind === 'pickup' && message.block === Block.Air &&
    message.cell.every((value, axis) => value === cell[axis])
  expect(first.filter(isPickup)).toHaveLength(1)
  expect(second.filter(isPickup)).toHaveLength(1)

  const local = new Session('local', 'Küste', record.seed, 'collect')
  local.time = record.time
  local.weatherTime = record.weatherTime!
  local.windTravel = record.windTravel!
  for (let tick = 0; tick < 24; tick++) local.island.advance(SIMULATION_STEP, () => false)
  expect(saved.time).toBeCloseTo(.075, 9)
  expect(saved.time).toBeCloseTo(local.time, 9)
  expect(saved.weatherTime).toBeCloseTo(611.4, 9)
  expect(saved.weatherTime).toBeCloseTo(local.weatherTime, 9)
  for (const [axis, distance] of local.windTravel.entries()) expect(saved.windTravel?.[axis]).toBeCloseTo(distance, 5)
  expect(first.at(-1)).toEqual(second.at(-1))
  expect(first.at(-1)).toMatchObject({ type: 'state', time: saved.time, weatherTime: saved.weatherTime })
})

test('a player in an online menu still returns to shore when offshore damage is lethal', () => {
  const record = roomRecord()
  record.players = { [firstAccount]: { inventory: Array(INVENTORY_SIZE).fill(null), offshore: { health: .25, exposure: OFFSHORE_GRACE } } }
  const room = new Room(record)
  const messages: ServerMessage[] = []
  room.join('a', runa, message => messages.push(message), firstAccount)
  room.input('a', { type: 'input', pose: { position: [8_000, 0, 0], yaw: 0, pitch: 0 }, motion: 'Swim',
    item: Block.Air, slot: 0, target: null, mine: false, place: false, force: false })
  room.command('a', { type: 'stop' })

  room.tick(.05)

  expect(messages).toContainEqual(expect.objectContaining({ type: 'return', cause: 'sea' }))
  expect(room.snapshot().players?.[firstAccount].offshore).toEqual({ health: 100, exposure: 0 })
})
