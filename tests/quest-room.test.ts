import { expect, test } from 'vitest'
import { Room } from '../server/room'
import { AchievementProgress } from '../src/game/achievements/journal'
import { Inventory } from '../src/game/inventory'
import type { NpcCard, NpcPose } from '../src/game/npcs/npc-wire'
import { QuestJournal } from '../src/game/quests/quest-log'
import { Wallet } from '../src/game/wallet/wallet'
import { readClientMessage } from '../src/multiplayer/protocol'
import type { Input, NpcDialogue, NpcQuest, NpcUpdate, QuestTracker, RoomRecord, ServerMessage } from '../src/multiplayer/protocol'
import { Block } from '../src/world/block-ids'
import { GENERATOR_VERSION } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'

const account = 'e'.repeat(64)
const code = 'E234567'

function record(mode: 'collect' | 'free'): RoomRecord {
  return { code, seed: 'Kiesel', mode, generator: GENERATOR_VERSION, time: 78, deltas: [], fires: [], owner: account,
    players: mode === 'collect' ? { [account]: { inventory: new Inventory().snapshot(), offshore: { health: 100, exposure: 0 } } } : undefined }
}

function joined(mode: 'collect' | 'free' = 'collect', quests = new QuestJournal()) {
  const room = new Room(record(mode))
  const messages: ServerMessage[] = []
  const welcome = room.join('a', { name: 'Runa', avatar: 'runa' }, message => messages.push(message), mode === 'collect' ? account : undefined,
    { wallet: new Wallet({ taler: 10 }), achievementGlobal: new AchievementProgress(), quests })
  wait(room, .3)
  return { room, messages, welcome, quests }
}

const ofType = <T extends ServerMessage['type']>(messages: readonly ServerMessage[], type: T) =>
  messages.filter((message): message is Extract<ServerMessage, { type: T }> => message.type === type)
const cards = (messages: readonly ServerMessage[]): NpcCard[] => ofType(messages, 'npcs').flatMap((update: NpcUpdate) => update.enter ?? [])
const lastPose = (messages: readonly ServerMessage[], npc: number): NpcPose =>
  ofType(messages, 'npcs').flatMap(update => update.poses ?? []).filter(pose => pose[0] === npc).at(-1)!

function wait(room: Room, seconds: number) {
  for (let elapsed = 0; elapsed < seconds; elapsed += .05) room.tick(.05)
}

/** Walk next to the NPC `npc`, wait out the talk cooldown and talk to it. */
function talkTo(room: Room, messages: readonly ServerMessage[], npc: number) {
  const [, x, y, z] = lastPose(messages, npc)
  const position: Vec3 = [x + 1.2, y, z]
  const input: Input = { type: 'input', pose: { position, yaw: 0, pitch: 0 }, item: Block.Stone, slot: 0, motion: 'Idle', target: null,
    mine: false, place: false, force: false }
  room.input('a', input)
  wait(room, 1)
  room.command('a', { type: 'talk', npc })
}

test('quest and ask commands name an NPC, a quest id and an action', () => {
  expect(readClientMessage(JSON.stringify({ type: 'quest', npc: 0, quest: 'q0', action: 'accept' }))).toMatchObject({ quest: 'q0' })
  for (const change of [{ quest: 'q' }, { quest: '../x' }, { action: 'steal' }, { npc: -1 }]) {
    expect(readClientMessage(JSON.stringify({ type: 'quest', npc: 0, quest: 'q0', action: 'view', ...change }))).toBeNull()
  }
  expect(readClientMessage(JSON.stringify({ type: 'npc-ask', npc: 2, topic: 'trade' }))).toMatchObject({ topic: 'trade' })
  expect(readClientMessage(JSON.stringify({ type: 'npc-ask', npc: 2, topic: 'gossip' }))).toBeNull()
})

test('the harbormaster offers a quest that is taken on, carried out, handed in for its reward and saved', () => {
  const { room, messages, welcome, quests } = joined()
  expect(welcome.quests).toEqual([])
  expect(welcome.questOffers).toContain(0)
  talkTo(room, messages, 0)
  const greeting = ofType(messages, 'npc-dialogue').at(-1) as NpcDialogue
  const offer = greeting.options.find(option => option.kind === 'quest')
  expect(offer).toMatchObject({ kind: 'quest', quest: 'q0', state: 'available' })
  // Besides its own quest the harbormaster hands out the bounties on the island's strongest mobs, where there are any.
  const questsOf = (dialogue: NpcDialogue) => dialogue.options.flatMap(option => option.kind === 'quest' ? [option.quest] : [])
  const bounties = questsOf(greeting).filter(quest => quest !== 'q0')
  expect(bounties.every(quest => quest === 'q300' || quest === 'q301')).toBe(true)

  room.command('a', { type: 'quest', npc: 0, quest: 'q0', action: 'accept' })
  const accepted = ofType(messages, 'npc-quest').at(-1) as NpcQuest
  expect(accepted.quest).toMatchObject({ id: 'q0', state: 'active' })
  const tracker = ofType(messages, 'quests').at(-1) as QuestTracker
  expect(tracker.quests.map(quest => quest.id)).toEqual(['q0'])
  expect(tracker.offers.includes(0)).toBe(bounties.length > 0)
  expect(quests.island(code, 0).record('q0')?.status).toBe('active')

  const [goal] = accepted.quest.objectives
  const target = cards(messages).find(card => goal.label.includes(card.name))!
  expect(target.id).not.toBe(0)
  talkTo(room, messages, target.id)
  expect((ofType(messages, 'npc-dialogue').at(-1) as NpcDialogue)).toMatchObject({ npc: target.id, text: expect.stringContaining('Grüße') })

  talkTo(room, messages, 0)
  expect((ofType(messages, 'npc-dialogue').at(-1) as NpcDialogue).options).toContainEqual(expect.objectContaining({ quest: 'q0', state: 'ready' }))
  room.command('a', { type: 'quest', npc: 0, quest: 'q0', action: 'complete' })
  const done = ofType(messages, 'npc-quest').at(-1) as NpcQuest
  expect(done.quest).toMatchObject({ state: 'done', text: done.quest.text })
  expect(ofType(messages, 'wallet').at(-1)).toMatchObject({ taler: 10 + done.quest.reward.taler })
  expect((ofType(messages, 'quests').at(-1) as QuestTracker).quests).toEqual([])
  expect(quests.island(code, 0).record('q0')?.status).toBe('done')

  talkTo(room, messages, 0)
  expect(questsOf(ofType(messages, 'npc-dialogue').at(-1) as NpcDialogue)).toEqual([...bounties, 'q400'])
  room.command('a', { type: 'quest', npc: 0, quest: 'q400', action: 'accept' })
  const provisions = ofType(messages, 'quests').at(-1)!.quests[0]
  expect(provisions).toMatchObject({ id: 'q400', state: 'active' })
  expect(provisions.objectives).toHaveLength(2)
})

test('a returning player sees the quests under way in the welcome', () => {
  const quests = new QuestJournal()
  quests.island(code, 0).accept('q0')
  const { welcome } = joined('collect', quests)
  expect(welcome.quests?.map(quest => quest.id)).toEqual(['q0'])
})

test('a quest cannot be handed in before it is done, and free builders get no quests', () => {
  const { room, messages } = joined()
  talkTo(room, messages, 0)
  room.command('a', { type: 'quest', npc: 0, quest: 'q0', action: 'complete' })
  expect(ofType(messages, 'notice').at(-1)).toMatchObject({ message: expect.stringMatching(/nicht/) })
  expect(ofType(messages, 'wallet')).toEqual([])

  const free = joined('free')
  talkTo(free.room, free.messages, 0)
  expect((ofType(free.messages, 'npc-dialogue').at(-1) as NpcDialogue).options).toEqual([{ kind: 'chat' }, expect.objectContaining({ kind: 'book', page: 0 })])
  free.room.command('a', { type: 'quest', npc: 0, quest: 'q0', action: 'accept' })
  expect(ofType(free.messages, 'npc-quest')).toEqual([])
})

test('an island reset forgets the quests of the old island, for players in the room and for those who come later', () => {
  const { room, messages, quests } = joined()
  talkTo(room, messages, 0)
  room.command('a', { type: 'quest', npc: 0, quest: 'q0', action: 'accept' })
  const absent = new QuestJournal()
  absent.island(code, 0).accept('q0')
  room.administer('a', { type: 'island-reset', seed: 'Kiesel~neu', biome: 'temperate', shape: 'oval', width: 256 }, () => {})
  expect(room.revision).toBe(1)
  const welcome = ofType(messages, 'welcome').at(-1)
  expect(welcome).toMatchObject({ reset: true, quests: [] })
  expect(quests.island(code, room.revision).record('q0')).toBeUndefined()
  expect(quests.snapshot()).toEqual({})
  expect(absent.island(code, room.revision).active).toEqual([])
})

test('an NPC lends the biome book in free building and answers only for existing pages', () => {
  const { room, messages } = joined('free')
  talkTo(room, messages, 0)
  const read = (page: number) => room.command('a', { type: 'npc-ask', topic: 'book', npc: 0, page })
  read(0)
  const first = ofType(messages, 'npc-dialogue').at(-1)!
  expect(first.text).toContain('1/2')
  expect(first.options).toContainEqual({ kind: 'book', page: 1, title: 'Weiterblättern' })
  read(1)
  const last = ofType(messages, 'npc-dialogue').at(-1)!
  expect(last.text).toContain('2/2')
  expect(last.options).toContainEqual({ kind: 'book', page: 0, title: 'Zurückblättern' })
  read(2)
  expect(ofType(messages, 'npc-dialogue').at(-1)).toBe(last)
  expect(readClientMessage(JSON.stringify({ type: 'npc-ask', topic: 'book', npc: 0, page: -1 }))).toBeNull()
})
