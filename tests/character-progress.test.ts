import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { Room } from '../server/room'
import { RoomStore } from '../server/room-store'
import type { CharacterProgress, Input, PlayerProgress, RoomRecord } from '../src/multiplayer/protocol'
import { Block, Item } from '../src/world/blocks'
import { GENERATOR_VERSION } from '../src/world/grid'

const owner = 'a'.repeat(64)
const legacyKey = 'b'.repeat(64)
const profile = { name: 'Frank', avatar: 'runa' } as const
const record: RoomRecord = {
  code: 'Z234567', seed: 'Kiesel', mode: 'collect', generator: GENERATOR_VERSION, time: 78, deltas: [], fires: [],
}
const log: PlayerProgress = {
  inventory: [{ id: Block.Log, count: 1 }, ...Array(23).fill(null)], offshore: { health: 100, exposure: 0 },
}

test('the newest backpack follows the character and survives old island saves and a server restart', () => {
  const directory = mkdtempSync(join(tmpdir(), 'wuerfelwild-inventory-'))
  try {
    const store = new RoomStore(directory)
    store.write({ ...record, players: { [legacyKey]: log } })
    const origin = new Room(store.read(record.code)!)
    const claim = () => origin.claimLegacy(owner, store.character(owner), legacyKey, () => {
      store.write(origin.snapshot())
      return true
    })
    const first = origin.join('traveler', profile, () => {}, owner, { dock: true, progress: claim })
    expect(first.player?.inventory).toEqual(log.inventory)
    expect(store.read(record.code)?.players?.[legacyKey]).toBeUndefined()
    origin.leave('traveler')

    const next = new Room({ ...record, code: 'A234567' })
    const arrival = next.join('traveler', profile, () => {}, owner, { dock: true, progress: () => ({ current: store.character(owner) }) })
    expect(arrival.player?.inventory).toEqual(log.inventory)
    next.command('traveler', { type: 'craft', recipe: 0, amount: 1 })
    next.command('traveler', { type: 'move', from: 0, to: 9 })
    store.write(next.snapshot())
    store.write(origin.snapshot())
    const restarted = new RoomStore(directory)
    const current = restarted.character(owner)!
    expect(current.revision).toBeGreaterThan(1)
    expect(current.inventory[0]).toBeNull()
    expect(current.inventory[9]).toEqual({ id: Block.Boards, count: 3 })

    const free = new Room({ ...record, code: 'B234567', mode: 'free' })
    expect(free.join('traveler', profile, () => {}, owner, { dock: true, progress: () => ({ current }) }).player).toBeUndefined()
    expect(free.snapshot().players).toBeUndefined()
    const returnTrip = origin.join('traveler', profile, () => {}, owner, { dock: true,
      progress: () => origin.claimLegacy(owner, current, legacyKey, () => { throw new Error('The key was already claimed') }) })
    expect(returnTrip.player?.inventory).toEqual(current.inventory)
  } finally { rmSync(directory, { recursive: true, force: true }) }
})

test('merging an old island inventory preserves both saves on overflow or a failed write', () => {
  const room = new Room({ ...record, players: { [legacyKey]: log } })
  const full: CharacterProgress = { ...log, inventory: Array.from({ length: 24 }, () => ({ id: Item.WoodPick, count: 1 })), revision: 5 }
  expect(room.claimLegacy(owner, full, legacyKey, () => { throw new Error('No free space') }))
    .toEqual({ current: full, legacyPending: true })
  expect(room.snapshot().players).toEqual({ [legacyKey]: log })

  const current: CharacterProgress = { inventory: Array(24).fill(null), offshore: { health: 100, exposure: 0 }, revision: 5 }
  expect(() => room.claimLegacy(owner, current, legacyKey, () => false)).toThrow(/gespeichert/)
  expect(room.snapshot().players).toEqual({ [legacyKey]: log })
  expect(room.claimLegacy(owner, current, legacyKey, () => true).current).toMatchObject({ revision: 6, inventory: log.inventory })
  expect(room.snapshot().players?.[legacyKey]).toBeUndefined()
})

test.each(['collect', 'free'] as const)('WatchYT resumes its own %s position after reopening the island', mode => {
  const directory = mkdtempSync(join(tmpdir(), 'wuerfelwild-position-'))
  try {
    const store = new RoomStore(directory)
    const room = new Room({ ...record, mode })
    const options = { rememberPosition: true }
    const start = room.join('first', profile, () => {}, owner, options).pose
    const pose = { position: [...start.position] as typeof start.position, yaw: 1.2, pitch: -.4 }
    pose.position[0] += .1
    const input: Input = { type: 'input', pose, motion: 'Walk', item: Block.Boards,
      target: null, mine: false, place: false, force: false, slot: 0 }
    room.input('first', input)
    room.leave('first')
    store.write(room.snapshot())

    const saved = new RoomStore(directory).read(record.code)!
    expect(saved.positions).toEqual({ [owner]: pose })
    const reopened = new Room(saved)
    expect(reopened.join('first', profile, () => {}, owner, options).pose).toEqual(pose)
    expect(reopened.join('other', profile, () => {}, legacyKey, options).pose).not.toEqual(pose)
  } finally { rmSync(directory, { recursive: true, force: true }) }
})

test('a saved position inside terrain falls back to the island spawn, while boat arrivals use the dock', () => {
  const blocked = { position: [.5, 2, .5] as [number, number, number], yaw: 1, pitch: 0 }
  const saved = { ...record, positions: { [owner]: blocked } }
  const returning = new Room(saved).join('returning', profile, () => {}, owner, { rememberPosition: true })
  const fresh = new Room(record).join('fresh', profile, () => {}, owner)
  expect(returning.pose).toEqual(fresh.pose)
  const room = new Room(saved)
  const arrival = room.join('arrival', profile, () => {}, owner, { dock: true, rememberPosition: true })
  expect(arrival.pose.position[2]).toBeGreaterThan(35)
  expect(room.snapshot().positions?.[owner]).toEqual(arrival.pose)
})
