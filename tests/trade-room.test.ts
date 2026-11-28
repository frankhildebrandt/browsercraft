import { expect, test } from 'vitest'
import { Room } from '../server/room'
import { MAX_NPCS } from '../src/game/npcs/npc-census'
import { AchievementProgress } from '../src/game/achievements/journal'
import { Inventory } from '../src/game/inventory'
import { buyPrice, sellPrice } from '../src/game/trade/pricing'
import { Wallet } from '../src/game/wallet/wallet'
import { readClientMessage } from '../src/multiplayer/protocol'
import type { Input, NpcDialogue, NpcTrade, NpcUpdate, RoomRecord, ServerMessage } from '../src/multiplayer/protocol'
import type { NpcCard, NpcPose } from '../src/game/npcs/npc-wire'
import { Block } from '../src/world/block-ids'
import { GENERATOR_VERSION } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'

const account = 'd'.repeat(64)

function record(mode: 'collect' | 'free'): RoomRecord {
  const inventory = new Inventory()
  inventory.add(Block.GoldOre, 6)
  return { code: 'D234567', seed: 'Kiesel', mode, generator: GENERATOR_VERSION, time: 78, deltas: [], fires: [],
    players: mode === 'collect' ? { [account]: { inventory: inventory.snapshot(), offshore: { health: 100, exposure: 0 } } } : undefined }
}

function joined(mode: 'collect' | 'free' = 'collect', taler = 200) {
  const room = new Room(record(mode))
  const messages: ServerMessage[] = []
  const global = new AchievementProgress()
  room.join('a', { name: 'Runa', avatar: 'runa' }, message => messages.push(message), mode === 'collect' ? account : undefined,
    { wallet: new Wallet({ taler }), achievementGlobal: global })
  for (let tick = 0; tick < 6; tick++) room.tick(.05)
  return { room, messages, global }
}

const updates = (messages: readonly ServerMessage[]) => messages.filter((message): message is NpcUpdate => message.type === 'npcs')
const trades = (messages: readonly ServerMessage[]) => messages.filter((message): message is NpcTrade => message.type === 'npc-trade')
const cards = (messages: readonly ServerMessage[]): NpcCard[] => updates(messages).flatMap(update => update.enter ?? [])
const merchant = (messages: readonly ServerMessage[]) => cards(messages).find(card => card.role === 'merchant')!

function lastPose(messages: readonly ServerMessage[], npc: number): NpcPose {
  return updates(messages).flatMap(update => update.poses ?? []).filter(pose => pose[0] === npc).at(-1)!
}

function walkTo(room: Room, position: Vec3) {
  const input: Input = { type: 'input', pose: { position, yaw: 0, pitch: 0 }, item: Block.Stone, slot: 0, motion: 'Idle', target: null,
    mine: false, place: false, force: false }
  room.input('a', input)
  room.tick(.05)
}

/** Walk up to the dock's general store, talk to it and ask for its wares. */
function visitStore(mode: 'collect' | 'free' = 'collect', taler = 200) {
  const visit = joined(mode, taler)
  const store = merchant(visit.messages)
  const [, x, y, z] = lastPose(visit.messages, store.id)
  walkTo(visit.room, [x + 1.2, y, z])
  visit.room.command('a', { type: 'talk', npc: store.id })
  visit.room.command('a', { type: 'npc-ask', npc: store.id, topic: 'trade' })
  return { ...visit, store }
}

const dialogues = (messages: readonly ServerMessage[]) => messages.filter((message): message is NpcDialogue => message.type === 'npc-dialogue')

test('the trade command names an NPC, an item, a side and a count of one stack at most', () => {
  const trade = { type: 'trade', npc: 2, item: Block.Torch, side: 'buy', count: 5 }
  expect(readClientMessage(JSON.stringify(trade))).toEqual(trade)
  for (const change of [{ npc: MAX_NPCS }, { item: 0 }, { item: 70000 }, { side: 'steal' }, { count: 0 }, { count: 51 }, { count: 2.5 }, { count: '3' }]) {
    expect(readClientMessage(JSON.stringify({ ...trade, ...change })), JSON.stringify(change)).toBeNull()
  }
})

test('every island has a general store at the dock', () => {
  const { messages } = joined()
  expect(merchant(messages)).toBeDefined()
})

test('a trader in collect mode greets with its stall among the choices and opens it on request', () => {
  const { messages, store } = visitStore()
  const [greeting] = dialogues(messages)
  expect(greeting).toMatchObject({ npc: store.id, text: expect.stringContaining(store.name) })
  expect(greeting.options).toContainEqual({ kind: 'trade' })
  const [open] = trades(messages)
  expect(open).toMatchObject({ npc: store.id, open: true, taler: 200 })
  expect(open.buy.length).toBeGreaterThanOrEqual(8)
  expect(open.buy.find(offer => offer.item === Block.Torch)?.price).toBe(sellPrice('merchant', Block.Torch))
  expect(open.sell).toEqual([expect.objectContaining({ item: Block.GoldOre, price: buyPrice(Block.GoldOre) })])
})

test('buying pays the trader, delivers the goods, counts the achievements and updates the stall', () => {
  const { room, messages, store, global } = visitStore()
  room.command('a', { type: 'trade', npc: store.id, item: Block.Torch, side: 'buy', count: 4 })
  const price = sellPrice('merchant', Block.Torch)! * 4
  expect(messages).toContainEqual({ type: 'wallet', taler: 200 - price, change: -price })
  const player = messages.filter(message => message.type === 'player').at(-1)
  expect(player && new Inventory(player.player.inventory).count(Block.Torch)).toBe(4)
  const update = trades(messages).at(-1)!
  const balance = messages.filter(message => message.type === 'wallet').at(-1)!
  expect(update).toMatchObject({ deal: { side: 'buy', item: Block.Torch, count: 4, taler: price }, taler: balance.type === 'wallet' && balance.taler })
  expect(update.open).toBeUndefined()
  expect(global.snapshot().totals).toMatchObject({ purchases: 1, traded: price })
})

test('selling takes the goods and pays the player', () => {
  const { room, messages, store, global } = visitStore()
  room.command('a', { type: 'trade', npc: store.id, item: Block.GoldOre, side: 'sell', count: 2 })
  const payment = buyPrice(Block.GoldOre) * 2
  expect(messages).toContainEqual({ type: 'wallet', taler: 200 + payment, change: payment })
  expect(trades(messages).at(-1)!.sell).toEqual([expect.objectContaining({ item: Block.GoldOre })])
  expect(global.snapshot().totals).toMatchObject({ sales: 1, traded: payment })
})

test('refused trades only explain why and change nothing', () => {
  const { room, messages, store } = visitStore('collect', 0)
  const before = messages.length
  room.command('a', { type: 'trade', npc: store.id, item: Block.Torch, side: 'buy', count: 1 })
  room.command('a', { type: 'trade', npc: store.id, item: Block.GoldOre, side: 'sell', count: 7 })
  room.command('a', { type: 'trade', npc: 0, item: Block.Torch, side: 'buy', count: 1 })
  room.command('a', { type: 'trade', npc: 13, item: Block.Torch, side: 'buy', count: 1 })
  const answers = messages.slice(before)
  expect(answers.filter(message => message.type === 'wallet' || message.type === 'player')).toEqual([])
  expect(answers.filter(message => message.type === 'notice').map(message => message.type === 'notice' && message.message)).toEqual([
    expect.stringMatching(/Taler/), expect.stringMatching(/nicht genug/), expect.stringMatching(/handelt nicht/),
  ])
})

test('a trader too far away does not trade', () => {
  const { room, messages } = joined()
  const store = merchant(messages)
  room.command('a', { type: 'trade', npc: store.id, item: Block.Torch, side: 'buy', count: 1 })
  expect(trades(messages)).toEqual([])
  expect(messages.at(-1)).toMatchObject({ type: 'notice', message: expect.stringMatching(/näher/) })
})

test('in free building a trader only talks and refuses to trade', () => {
  const { room, messages, store } = visitStore('free')
  expect(dialogues(messages)[0].options).toEqual([{ kind: 'chat' }, expect.objectContaining({ kind: 'book', page: 0 })])
  expect(trades(messages)).toEqual([])
  room.command('a', { type: 'trade', npc: store.id, item: Block.Torch, side: 'buy', count: 1 })
  expect(trades(messages)).toEqual([])
  expect(messages.at(-1)).toMatchObject({ type: 'notice', message: expect.stringMatching(/Freibau/) })
})
