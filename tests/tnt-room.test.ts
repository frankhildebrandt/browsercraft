import { expect, test } from 'vitest'
import { Room } from '../server/room'
import { INVENTORY_SIZE } from '../src/game/inventory'
import { EYE } from '../src/game/player'
import type { Pose } from '../src/game/player'
import { viewDirection } from '../src/game/player'
import type { Input, RoomRecord, ServerMessage, TntExplode, TntPrimed } from '../src/multiplayer/protocol'
import { Block, Item } from '../src/world/block-ids'
import { GENERATOR_VERSION, SIZE, chunkOf } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import { raycast } from '../src/world/raycast'
import { World } from '../src/world/world'
import { blocks } from '../src/blocks/catalog'
import { blastShelter } from '../src/game/tnt/blast-shelter'

const account = 'b'.repeat(64)
const runa = { name: 'Runa', avatar: 'runa' } as const

function record(mode: 'free' | 'collect'): RoomRecord {
  const inventory = [{ id: Block.Tnt, count: 4 }, { id: Item.Firestarter, count: 1 }, ...Array(INVENTORY_SIZE - 2).fill(null)]
  return { code: 'T234567', seed: 'Kiesel', mode, generator: GENERATOR_VERSION, time: 78, deltas: [], fires: [],
    players: mode === 'collect' ? { [account]: { inventory, offshore: { health: 100, exposure: 0 }, satiation: 100 } } : undefined }
}

/** The generated island around `[x, z]`, loaded one chunk around. */
function probe(x: number, z: number) {
  const world = new World('probe', 'Kiesel', [], GENERATOR_VERSION, true)
  for (let cz = chunkOf(z - SIZE); cz <= chunkOf(z + SIZE); cz++) for (let cx = chunkOf(x - SIZE); cx <= chunkOf(x + SIZE); cx++) {
    const column = world.request(cx, cz)
    const { data, oceanFloor, sections } = world.terrain.generateColumn(cx, cz)
    world.acceptData(cx, cz, column.revision, data, oceanFloor, sections)
  }
  return world
}

/** A pose on open, unprotected ground inland from the dock looking down ahead, with the cell it aims at. */
function inland(dock: Pose): { pose: Pose; ground: Vec3; aimed: Vec3 } {
  for (let dz = 40; dz < 160; dz += 7) for (let dx = -30; dx <= 30; dx += 10) {
    const x = Math.floor(dock.position[0]) + dx + .5, z = Math.floor(dock.position[2]) - dz + .5
    const world = probe(x, z)
    const sheltered = blastShelter(world)
    let y = 200
    while (y > 0 && !blocks[world.read(Math.floor(x), y - 1, Math.floor(z))]?.solid) y--
    const pose: Pose = { position: [x, y, z], yaw: 0, pitch: -.5 }
    const hit = raycast([x, y + EYE, z], viewDirection(pose, [0, 0, 0]), world.read)
    if (hit && blocks[hit.block]?.solid && hit.face[1] === 1 && !sheltered(hit.cell) &&
      world.read(...hit.adjacent) === Block.Air && !world.submerged(x, y, z)) return { pose, ground: hit.cell, aimed: hit.adjacent }
  }
  throw new Error('Kein freier Sprengplatz gefunden.')
}

/** A player who sets a charge down in front of them on the dock and lights it. */
function lightCharge(mode: 'free' | 'collect') {
  const room = new Room(record(mode))
  const messages: ServerMessage[] = []
  const welcome = room.join('a', runa, message => messages.push(message), mode === 'collect' ? account : undefined)
  room.command('a', { type: 'resume' })
  const { pose, ground, aimed: charge } = inland(welcome.pose)
  const use = (item: number, slot: number, target: Vec3) => {
    const input: Input = { type: 'input', pose, item, slot: mode === 'collect' ? slot : undefined, motion: 'Idle', target,
      mine: false, place: true, force: false, interact: true }
    room.input('a', input)
    room.tick(.05)
    for (let i = 0; i < 5; i++) room.tick(.05)
  }
  use(Block.Tnt, 0, ground)
  use(mode === 'collect' ? Item.Firestarter : Block.Torch, 1, charge)
  return { room, messages, charge, welcome }
}

const ofType = <T extends ServerMessage['type']>(messages: readonly ServerMessage[], type: T) =>
  messages.filter((message): message is Extract<ServerMessage, { type: T }> => message.type === type)

test('a lit charge is announced, goes off four seconds later and throws the player back', () => {
  const { room, messages, charge } = lightCharge('free')
  const [primed] = ofType(messages, 'tnt-primed') as TntPrimed[]
  expect(primed).toMatchObject({ cell: charge })
  expect(ofType(messages, 'block').filter(message => message.cell.join() === charge.join()).map(message => message.block)).toEqual([Block.Tnt])
  const late: ServerMessage[] = []
  expect(room.join('b', { name: 'Ole', avatar: 'runa' }, message => late.push(message)).primed).toEqual([
    { id: primed.id, cell: charge, detonateAt: primed.detonateAt }])
  for (let t = 0; t < 4.2; t += .05) room.tick(.05)
  const [blast] = ofType(messages, 'tnt-explode') as TntExplode[]
  expect(blast).toMatchObject({ id: primed.id, cell: charge, })
  expect(blast.removed.length).toBeGreaterThan(10)
  expect(blast.impulse![1]).toBeGreaterThan(0)
  expect(ofType(messages, 'health')).toEqual([])
  expect(ofType(late, 'tnt-explode')).toHaveLength(1)
})

test('in survival the blast hurts its igniter, who earns the Sprengmeister achievement', () => {
  const { room, messages } = lightCharge('collect')
  expect(ofType(messages, 'tnt-primed')).toHaveLength(1)
  for (let t = 0; t < 4.2; t += .05) room.tick(.05)
  const health = ofType(messages, 'health').at(-1)!
  expect(health.offshore.health).toBeLessThan(80)
  expect(ofType(messages, 'achievements').flatMap(message => message.unlocks.map(unlock => unlock.id))).toContain('global-blasts-1')
  expect(room.snapshot().players![account].inventory[0]).toEqual({ id: Block.Tnt, count: 3 })
})
