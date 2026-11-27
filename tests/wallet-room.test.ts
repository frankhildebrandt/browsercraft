import { expect, test } from 'vitest'
import { Room } from '../server/room'
import { AchievementProgress } from '../src/game/achievements/journal'
import { recipes } from '../src/game/crafting'
import { Inventory } from '../src/game/inventory'
import { ADMIN_TALER_GRANT } from '../src/game/wallet/rewards'
import { TALER_CAP, Wallet } from '../src/game/wallet/wallet'
import { readClientMessage } from '../src/multiplayer/protocol'
import type { RoomRecord, ServerMessage } from '../src/multiplayer/protocol'
import { Block } from '../src/world/block-ids'
import { GENERATOR_VERSION } from '../src/world/grid'

const account = 'c'.repeat(64)
const profile = { name: 'Frank', avatar: 'runa' } as const
const write = () => {}

function record(): RoomRecord {
  const inventory = new Inventory()
  inventory.add(Block.Log, 10)
  return { code: 'C234567', seed: 'temperate:Taler~wild', generator: GENERATOR_VERSION, width: 256, shape: 'oval',
    biome: 'temperate', mode: 'collect', owner: account, time: 78, deltas: [], fires: [],
    players: { [account]: { inventory: inventory.snapshot(), offshore: { health: 100, exposure: 0 } } } }
}

function join(options: { admin?: boolean; wallet?: Wallet; global?: AchievementProgress } = {}) {
  const room = new Room(record())
  const events: ServerMessage[] = []
  const welcome = room.join('player', profile, event => events.push(event), account,
    { admin: options.admin, wallet: options.wallet, achievementGlobal: options.global })
  return { room, events, welcome, wallets: () => events.filter(event => event.type === 'wallet') }
}

function craftBoards(room: Room) {
  room.command('player', { type: 'stop' })
  room.command('player', { type: 'craft', recipe: recipes.findIndex(recipe => recipe.result.id === Block.Boards), amount: 2 })
}

test('the welcome tells the client its balance and whether it may grant Taler', () => {
  expect(join({ wallet: new Wallet({ taler: 42 }) }).welcome).toMatchObject({ taler: 42 })
  expect(join().welcome.serverAdmin).toBeUndefined()
  expect(join({ admin: true }).welcome.serverAdmin).toBe(true)
})

test('unlocking a global achievement credits its tier reward and tells the client the change', () => {
  const wallet = new Wallet()
  const { room, wallets } = join({ wallet })
  craftBoards(room)
  expect(wallet.balance).toBe(10)
  expect(wallets()).toEqual([{ type: 'wallet', taler: 10, change: 10 }])
  expect(room.dirty).toBe(true)
})

test('an island reset cannot pay a global achievement a second time', () => {
  const wallet = new Wallet(), global = new AchievementProgress()
  const { room, wallets } = join({ wallet, global })
  craftBoards(room)
  room.administer('player', { type: 'island-reset', seed: 'temperate:Taler~neu', biome: 'temperate', shape: 'oval', width: 256 }, write)
  craftBoards(room)
  expect(wallets()).toHaveLength(1)
  expect(wallet.balance).toBe(10)
})

test('only server admins can grant themselves Taler, island owners cannot', () => {
  const owner = join({ wallet: new Wallet() })
  owner.room.administer('player', { type: 'taler-grant' }, write)
  expect(owner.wallets()).toEqual([])
  expect(owner.events.at(-1)).toMatchObject({ type: 'admin-result', success: false })

  const wallet = new Wallet()
  const admin = join({ admin: true, wallet })
  admin.room.administer('player', { type: 'taler-grant' }, write)
  expect(wallet.balance).toBe(ADMIN_TALER_GRANT)
  expect(admin.wallets()).toEqual([{ type: 'wallet', taler: ADMIN_TALER_GRANT, change: ADMIN_TALER_GRANT }])
  expect(admin.events.at(-1)).toMatchObject({ type: 'admin-result', success: true })
})

test('a full wallet refuses the admin grant', () => {
  const { room, events, wallets } = join({ admin: true, wallet: new Wallet({ taler: TALER_CAP }) })
  room.administer('player', { type: 'taler-grant' }, write)
  expect(wallets()).toEqual([])
  expect(events.at(-1)).toMatchObject({ type: 'admin-result', success: false })
})

test('the grant command passes the protocol validator with the island revision every command carries', () => {
  expect(readClientMessage(JSON.stringify({ type: 'taler-grant', islandRevision: 3 }))).toEqual({ type: 'taler-grant', islandRevision: 3 })
})
