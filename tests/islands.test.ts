import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { Room } from '../server/room'
import { RoomStore } from '../server/room-store'
import { Fires } from '../src/game/fire'
import { bodyClear } from '../src/game/player'
import { Voyage } from '../src/game/voyage'
import { readClientMessage } from '../src/multiplayer/protocol'
import type { Destination, Input, RoomRecord } from '../src/multiplayer/protocol'
import { Block, isDockBlock } from '../src/world/blocks'
import { constructionMesh } from '../src/world/construction-overview'
import { ConstructionTiles, tileCoord } from '../src/world/construction-tiles'
import { MOORED_BOAT } from '../src/world/dock'
import { CONNECTED_PREFABS_GENERATOR_VERSION, GENERATOR_VERSION, MAX, cellCoordinates, cellIndex, chunkOf, columnKey } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import { raycast } from '../src/world/raycast'
import { ATLAS_TILES } from '../src/world/tiles'
import { flowingWater } from '../src/world/water-level'
import { World } from '../src/world/world'

const origin: RoomRecord = {
  code: 'A234567', seed: 'Kiesel', island: 'Birkenhafen', generator: GENERATOR_VERSION, biome: 'temperate', width: 256, shape: 'oval',
  time: 78, deltas: [], fires: [], mode: 'free',
}
const goal = { code: 'B234567', name: 'Silberbucht', mode: 'collect', count: 1 } as const
const route: Destination = { code: goal.code, name: goal.name, location: { cell: [1, 0] } }
const profile = { name: 'Mira', avatar: 'mira' } as const
const compact = (name: string, seed = origin.seed) =>
  new World(name, seed, [], GENERATOR_VERSION, true, undefined, origin.width, origin.shape, origin.biome)

function loadDock(world: World) {
  const cz = chunkOf(world.dock.position[2])
  for (const x of [-1, 0]) {
    for (const z of [cz - 1, cz, cz + 1]) {
      if (z > chunkOf(world.max)) continue
      world.acceptData(x, z, world.request(x, z).revision, world.terrain.generate(x, z))
    }
  }
}

test('a dock crosses columns and keeps its collision, dry clearance and protection after reload', () => {
  const world = compact('island')
  loadDock(world)
  const landing = world.dock.position
  const deck: Vec3 = [Math.floor(landing[0]), landing[1] - 1, Math.floor(landing[2])]
  expect(world.read(...deck)).toBe(Block.Dock)
  expect(world.read(-1, deck[1], deck[2])).toBe(Block.Dock)
  expect(bodyClear(landing, world.read)).toBe(true)
  expect(world.submerged(...landing)).toBe(false)
  expect(raycast([landing[0], landing[1] + 1.7, landing[2]], [0, -1, 0], world.read)?.block).toBe(Block.Dock)
  expect(world.set(...deck, Block.Air)).toBe(false)
  expect(world.set(0, deck[1] + 1, deck[2], Block.Stone)).toBe(false)
  expect(world.writeFlow(0, deck[1] + 1, deck[2], flowingWater(64))).toBe(false)
  expect(new Fires(world).light(deck)).toBe(false)
  world.applyRemote(...deck, Block.Air)
  world.remove(0, chunkOf(deck[2]))
  loadDock(world)
  expect(world.read(...deck)).toBe(Block.Dock)
  expect(bodyClear(landing, world.read)).toBe(true)
  expect(world.snapshot()).toHaveLength(0)
})

test('current island docks are lit and deterministic across seeds and chunk loading', () => {
  const current = compact('current')
  const untouched = compact('untouched')
  const different = compact('different', 'Silberbucht')
  loadDock(current)
  expect([...current.dock.constructionBlocks()]).toEqual([...untouched.dock.constructionBlocks()])
  expect([...current.dock.constructionBlocks()]).not.toEqual([...different.dock.constructionBlocks()])
  const lamps = current.torchesNear(current.dock.position, 40)
  expect(lamps.length).toBeGreaterThanOrEqual(4)
  for (const lamp of lamps) {
    expect(current.read(...lamp)).toBe(Block.DockTorch)
    expect(current.set(...lamp, Block.Air)).toBe(false)
  }
})

test('compact and large harbors enter the construction mesh without loaded chunks or saved dock edits', () => {
  const harbor = new World('new', 'alpen:Kiesel', undefined, CONNECTED_PREFABS_GENERATOR_VERSION, true, undefined, 2048, 'rectangle')
  for (const world of [compact('compact'), harbor]) {
    const deck = world.dock.position.map(Math.floor) as Vec3
    deck[1]--
    const cells = new Map(world.constructionBlocks())
    expect(isDockBlock(cells.get(cellIndex(...deck))!)).toBe(true)
    const tiles = new ConstructionTiles()
    for (const [index, block] of cells) tiles.set(index, block)
    const tile = tiles.get(tileCoord(deck).join(','))!
    const mesh = constructionMesh(tile.coord, tiles.payload(tile), new Uint8Array(ATLAS_TILES ** 2 * 3).fill(255))
    expect(mesh.indices.length).toBeGreaterThan(0)
    expect(world.columns.has(columnKey(chunkOf(deck[0]), chunkOf(deck[2])))).toBe(false)
    expect(world.snapshot()).toHaveLength(0)
  }
  expect([...harbor.constructionBlocks()].some(([index, block]) => {
    const [, y, z] = cellCoordinates(index)
    return z > MAX && y > 37 && block !== Block.DockTorch
  })).toBe(true)
})

test('players start at the pier, may depart only there, and land on a free spot in the destination mode', () => {
  const room = new Room(origin)
  const arrival = room.join('a', profile, () => {})
  const dock = compact('dock').dock
  expect(dock.atLanding(arrival.pose.position)).toBe(true)
  const input: Input = { type: 'input', pose: { position: [...dock.position], yaw: 0, pitch: 0 },
    item: Block.Boards, motion: 'Idle', mine: false, place: false, force: false, target: null }
  const [x, y, z] = dock.position
  room.input('a', { ...input, pose: { ...input.pose, position: [x, y, z - 40] } })
  expect(() => room.departure('a')).toThrow('Anleger')
  room.input('a', input)
  expect(room.departure('a')).toEqual(profile)

  const other = new Room({ ...origin, island: goal.name, code: goal.code, mode: goal.mode })
  const first = other.join('b', profile, () => {}, 'account-b', { dock: true })
  const second = other.join('a', room.departure('a'), () => {}, 'account-a', { dock: true })
  expect(first.island).toBe(goal.name)
  expect(second.mode).toBe('collect')
  expect(second.player?.inventory.every(slot => slot === null)).toBe(true)
  expect(dock.atLanding(first.pose.position) && dock.atLanding(second.pose.position)).toBe(true)
  expect(first.pose.position).not.toEqual(second.pose.position)
  expect(other.snapshot().island).toBe(goal.name)
})

test('an admin can reset a room with its existing island settings', () => {
  const layout = { biome: 'alpen', width: 512, shape: 'wild' } as const
  const seed = 'alpen:Kiesel'
  const room = new Room({ ...origin, seed, generator: GENERATOR_VERSION, width: layout.width, shape: layout.shape,
    weatherOverride: 'snow', skyOverride: 'aurora', deltas: [cellIndex(0, 10, 0) * 16 + Block.Air] })
  const welcomes: Array<{ reset?: true; islandRevision?: number }> = []
  room.join('admin', profile, message => {
    if (message.type === 'welcome') welcomes.push(message)
  }, undefined, { admin: true })
  room.join('guest', profile, () => {})
  const snapshots: RoomRecord[] = []
  const reset = { type: 'island-reset', seed, ...layout } as const
  room.administer('guest', reset, saved => snapshots.push(saved))
  expect(snapshots).toHaveLength(0)
  expect(room.snapshot().deltas).toHaveLength(1)

  room.administer('admin', reset, saved => snapshots.push(saved))
  expect(snapshots).toHaveLength(1)
  expect(room.snapshot()).toMatchObject({ seed, width: layout.width, shape: layout.shape, deltas: [], islandRevision: 1,
    weatherOverride: 'snow', skyOverride: 'aurora' })
  expect(welcomes).toMatchObject([{ reset: true, islandRevision: 1 }])

  const differentSeed = 'vulkan:Klippen am Meer'
  const edit = { ...reset, seed: differentSeed }
  expect(readClientMessage(JSON.stringify(edit))).toEqual(edit)
  expect(readClientMessage(JSON.stringify({ ...edit, seed: ' ' }))).toBeNull()
  expect(readClientMessage(JSON.stringify({ ...edit, seed: 'a'.repeat(81) }))).toBeNull()
  room.administer('admin', edit, saved => snapshots.push(saved))
  expect(snapshots[1]).toMatchObject({ seed: differentSeed, biome: 'alpen', islandRevision: 2 })
  expect(new Room(snapshots[1]).join('late', profile, () => {})).toMatchObject({ seed: differentSeed, biome: 'alpen' })

  const environment = { time: 235, weatherOverride: 'clear', skyOverride: 'goldSunset', effectOverride: 'sand' } as const
  const replacement = { ...edit, environment }
  expect(readClientMessage(JSON.stringify(replacement))).toEqual(replacement)
  expect(readClientMessage(JSON.stringify({ ...edit, environment: { ...environment, time: 480 } }))).toBeNull()
  expect(readClientMessage(JSON.stringify({ ...edit, environment: { ...environment, skyOverride: 'constructor' } }))).toBeNull()
  room.administer('admin', replacement, saved => snapshots.push(saved))
  expect(snapshots[2]).toMatchObject({ ...environment, islandRevision: 3 })
  expect(welcomes[2]).toMatchObject({ ...environment, reset: true, islandRevision: 3 })
  expect(new Room(snapshots[2]).join('late', profile, () => {})).toMatchObject(environment)
})

test('the voyage reaches open sea before switching worlds and waits for destination chunks', () => {
  const voyage = new Voyage(route, 78)
  expect(voyage.frame().boat.position).toEqual(MOORED_BOAT)
  expect(voyage.advance(2, false)).toBeUndefined()
  expect(voyage.frame().boat.position[2]).toBeGreaterThan(MOORED_BOAT[2])
  expect(voyage.advance(voyage.duration * .30, false)).toBe('transfer')
  expect(voyage.frame().boat.position[2]).toBeGreaterThan(MAX + 174)
  expect(voyage.advance(voyage.duration * .34, false)).toBeUndefined()
  expect(voyage.phase).toBe('sea')
  voyage.accepted = true
  voyage.advance(1, false)
  expect(voyage.phase).toBe('sea')
  voyage.advance(.01, true)
  expect(voyage.phase).toBe('arrival')
  expect(voyage.frame().boat.heading).toBe(0)
  expect(voyage.advance(voyage.duration * .36 + .01, true)).toBe('landed')
  expect(voyage.islandFrame().boat.position).toEqual(MOORED_BOAT)
})

test('a refused transfer sails back to its original dock', () => {
  const voyage = new Voyage(route, 78)
  expect(voyage.advance(voyage.duration * .30, false)).toBe('transfer')
  voyage.failure = 'Die Insel ist voll.'
  voyage.advance(voyage.duration * .34, true)
  expect(voyage.phase).toBe('arrival')
  expect(voyage.advance(voyage.duration * .36 + .01, true)).toBe('landed')
  expect(voyage.islandFrame().boat.position).toEqual(MOORED_BOAT)
})

test.each([[300, 30], [480, 60], [660, 90]])('a %dm voyage lasts %ds when the pier is ready', (distance, duration) => {
  const voyage = new Voyage({ code: goal.code, name: goal.name, location: { cell: [1, 0], position: [distance, 0] } }, 78)
  expect(voyage.duration).toBe(duration)
  expect(voyage.advance(duration * .30 + .01, false)).toBe('transfer')
  voyage.accepted = true
  voyage.advance(duration * .34, true)
  expect(voyage.advance(duration * .36 - .02, true)).toBeUndefined()
  expect(voyage.advance(.02, true)).toBe('landed')
})

test('skipping still requests the transfer once and waits for the new pier', () => {
  const voyage = new Voyage(route, 78)
  voyage.skipping = true
  expect(voyage.advance(0, false)).toBe('transfer')
  expect(voyage.advance(0, true)).toBeUndefined()
  voyage.accepted = true
  expect(voyage.advance(0, false)).toBeUndefined()
  expect(voyage.advance(0, true)).toBe('landed')
})

test('the directory includes unloaded named and legacy islands and validates the voyage request', () => {
  const directory = mkdtempSync(join(tmpdir(), 'wuerfelwild-islands-'))
  try {
    const store = new RoomStore(directory)
    // Simulate existing rooms on a fresh process before the directory has been opened.
    store.write({ ...origin, island: undefined })
    writeFileSync(join(directory, 'ignore.tmp'), 'ignored')
    expect(store.list()).toEqual([{ code: origin.code, name: origin.seed, count: 0, mode: 'free', biome: 'temperate' }])
    store.write({ ...origin, code: goal.code, island: goal.name, mode: goal.mode })
    expect(store.list()).toContainEqual({ ...goal, count: 0, biome: 'temperate' })
    expect(store.read(goal.code)?.island).toBe(goal.name)
    const request = { type: 'sail', code: goal.code, legacyKey: 'a'.repeat(32) }
    expect(readClientMessage(JSON.stringify(request))).toEqual(request)
    expect(readClientMessage(JSON.stringify({ ...request, code: '../data' }))).toBeNull()
    expect(readClientMessage(JSON.stringify({ ...request, legacyKey: '' }))).toBeNull()
    const charter = { type: 'explore', course: 123 }
    expect(readClientMessage(JSON.stringify(charter))).toEqual(charter)
    expect(readClientMessage(JSON.stringify({ ...charter, course: null }))).toBeNull()
    expect(readClientMessage(JSON.stringify({ ...charter, course: 361 }))).toBeNull()
    expect(readClientMessage(JSON.stringify({ type: 'explore', cell: [1, 0] }))).toBeNull()
    expect(readClientMessage(JSON.stringify({ type: 'sail-new', island: { mode: 'free' } }))).toBeNull()
  } finally { rmSync(directory, { recursive: true, force: true }) }
})
