import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Room } from '../server/room'
import type { MobFoe } from '../server/champion'
import type { RoomMobs } from '../server/room-mobs'
import { AchievementProgress } from '../src/game/achievements/journal'
import { mobXp, species } from '../src/game/combat/bestiary'
import type { MobKind } from '../src/game/combat/bestiary'
import { classStats } from '../src/game/combat/classes'
import { MOB_MOTION } from '../src/game/combat/combat-wire'
import type { CombatEvent, MobPose } from '../src/game/combat/combat-wire'
import type { CombatProgress } from '../src/game/combat/progress'
import { Inventory } from '../src/game/inventory'
import { QuestJournal } from '../src/game/quests/quest-log'
import { Wallet } from '../src/game/wallet/wallet'
import type { CombatUpdate, Input, NpcDialogue, NpcQuest, QuestTracker, RoomRecord, ServerMessage } from '../src/multiplayer/protocol'
import { Block, Item } from '../src/world/block-ids'
import { GENERATOR_VERSION } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'

const account = 'c'.repeat(64)
const code = 'M234567'

// Every roll lands in the middle: no misses, no critical hits, no spread.
beforeEach(() => { vi.spyOn(Math, 'random').mockReturnValue(.5) })
afterEach(() => { vi.restoreAllMocks() })

function record(mode: 'collect' | 'free', combat?: CombatProgress, health = 100): RoomRecord {
  return { code, seed: 'temperate:Wildwechsel', mode, generator: GENERATOR_VERSION, time: 78, deltas: [], fires: [], owner: account,
    players: mode === 'collect' ? { [account]: { inventory: new Inventory().snapshot(), offshore: { health, exposure: 0 }, ...(combat && { combat }) } } : undefined }
}

const ofType = <T extends ServerMessage['type']>(messages: readonly ServerMessage[], type: T) =>
  messages.filter((message): message is Extract<ServerMessage, { type: T }> => message.type === type)

function joined(mode: 'collect' | 'free' = 'collect', combat?: CombatProgress, startHealth = 100) {
  const room = new Room(record(mode, combat, startHealth))
  const messages: ServerMessage[] = []
  const wallet = new Wallet({ taler: 10 })
  const quests = new QuestJournal()
  const welcome = room.join('a', { name: 'Runa', avatar: 'runa' }, message => messages.push(message), mode === 'collect' ? account : undefined,
    { wallet, achievementGlobal: new AchievementProgress(), quests })
  const mobs = (room as unknown as { mobs: RoomMobs }).mobs
  let position: Vec3 = [...welcome.pose.position]
  /** Stand at `at` and look at `towards`. */
  const stand = (at: Vec3, towards?: Vec3) => {
    position = at
    const yaw = towards ? Math.atan2(at[0] - towards[0], at[2] - towards[2]) : 0
    const input: Input = { type: 'input', pose: { position: at, yaw, pitch: 0 }, item: Block.Stone, slot: 0, motion: 'Idle', target: null,
      mine: false, place: false, force: false }
    room.input('a', input)
  }
  /** Let `seconds` pass; the character keeps looking at mob `facing`. */
  const wait = (seconds: number, facing?: number) => {
    for (let elapsed = 0; elapsed < seconds - 1e-9; elapsed += .05) {
      const mob = facing === undefined ? undefined : mobs.inspect(facing)
      if (mob) stand(position, mob.position)
      room.tick(.05)
    }
  }
  const state = () => ofType(messages, 'combat').at(-1) as CombatUpdate
  const events = () => ofType(messages, 'combat-events').flatMap(message => message.events)
  const pose = (id: number): MobPose | undefined => ofType(messages, 'mobs').flatMap(update => update.poses ?? []).filter(([mob]) => mob === id).at(-1)
  /** Put a mob `distance` blocks east of the character. */
  const summon = (kind: MobKind, level: number, distance = 3) => {
    const id = mobs.summon(kind, level, [position[0] + distance, position[1], position[2]])
    if (id === undefined) throw new Error(`Kein Platz für ${kind}`)
    return id
  }
  const health = () => room.snapshot().players?.[account]?.offshore.health ?? 100
  /** Step next to the resident `npc`, wait out the talk cooldown and speak to it. */
  const talkTo = (npc: number) => {
    const [, x, y, z] = ofType(messages, 'npcs').flatMap(update => update.poses ?? []).filter(([id]) => id === npc).at(-1)!
    stand([x + 1.2, y, z])
    wait(1)
    room.command('a', { type: 'talk', npc })
  }
  stand(position)
  wait(.3)
  return { room, messages, welcome, wallet, quests, mobs, stand, wait, state, events, pose, summon, health, talkTo, get position() { return position } }
}

const named = <T extends CombatEvent[0]>(events: readonly CombatEvent[], type: T) =>
  events.filter((event): event is Extract<CombatEvent, [T, ...unknown[]]> => event[0] === type)

test('a new character is a wanderer at level 1 and learns of the wildlife around it', () => {
  const { state, messages, mobs } = joined()
  expect(state()).toMatchObject({ level: 1, xp: 0, target: null, attacking: false, fighting: false, pace: 1, auras: [] })
  expect(state().class).toBeUndefined()
  expect(state().maxHealth).toBe(classStats('wanderer', 1).maxHealth)
  expect(state().cooldowns).toEqual([0])
  // The camps around the dock settle one after the other, and the client is told who lives there.
  const entered = ofType(messages, 'mobs').flatMap(update => update.enter ?? [])
  expect(mobs.present.length).toBeGreaterThan(0)
  expect(entered.map(card => card.id).sort()).toEqual([...mobs.present].sort())
  for (const { kind } of entered) expect(species(kind).behaviour.temper).not.toBe('hostile')
})

test('a character chooses a class, which the island saves and keeps for the next visit', () => {
  const { room, state, messages, wait } = joined()
  room.command('a', { type: 'combat-class', class: 'guardian' })
  wait(.2)
  expect(ofType(messages, 'notice').at(-1)).toEqual({ type: 'notice', message: 'Du bist jetzt Klingenwächter.' })
  expect(state()).toMatchObject({ class: 'guardian', level: 1, maxHealth: classStats('guardian', 1).maxHealth, resource: 0 })
  expect(state().cooldowns).toHaveLength(6)
  expect(room.snapshot().players?.[account].combat).toEqual({ class: 'guardian', level: 1, xp: 0 })

  const again = new Room(room.snapshot())
  const later: ServerMessage[] = []
  again.join('b', { name: 'Runa', avatar: 'runa' }, message => later.push(message), account)
  for (let step = 0; step < 6; step++) again.tick(.05)
  expect(ofType(later, 'combat').at(-1)).toMatchObject({ class: 'guardian', level: 1 })
})

test('a guardian selects a mob, fights it down with its abilities and earns experience and Taler', () => {
  const fight = joined('collect', { class: 'guardian', level: 1, xp: 0 })
  const { room, wait, state, events, pose, mobs, wallet } = fight
  const boar = fight.summon('bristle-boar', 2)
  wait(.2)
  expect(pose(boar)?.[6]).toBe(1000)
  expect(mobs.inspect(boar)).toMatchObject({ kind: 'bristle-boar', level: 2, state: 'idle' })

  room.command('a', { type: 'combat-target', mob: boar, attack: true })
  wait(.3, boar)
  expect(state()).toMatchObject({ target: boar, attacking: true, fighting: true })
  // A neutral mob fights back once it is hit.
  wait(3, boar)
  expect(mobs.inspect(boar)).toMatchObject({ state: 'fight', target: 'a' })
  const hits = named(events(), 'hit')
  expect(hits.some(([, from, to, ability]) => from === 'a' && to === boar && ability === 'slash')).toBe(true)
  expect(hits.some(([, from, to]) => from === boar && to === 'a')).toBe(true)
  expect(fight.health()).toBeLessThan(100)
  // Hits with the basic attack build up the resource of the class.
  expect(state().resource).toBeGreaterThan(0)

  // A special ability costs resource, deals blunt damage and goes on cooldown.
  wait(4, boar)
  const before = named(events(), 'hit').length
  expect(state().resource).toBeGreaterThanOrEqual(25)
  room.command('a', { type: 'combat-use', slot: 1 })
  wait(.2, boar)
  expect(named(events(), 'hit').slice(before).some(([, from, , ability]) => from === 'a' && ability === 'heavy-blow')).toBe(true)
  expect(state().cooldowns[1]).toBeGreaterThan(4)
  expect(state().gcd).toBeGreaterThan(0)

  // The boar outlives the heavy blow and falls to the hits that follow.
  expect(mobs.inspect(boar)?.state).toBe('fight')
  wait(8, boar)
  expect(named(events(), 'die')).toEqual([['die', boar]])
  expect(pose(boar)).toMatchObject({ 5: MOB_MOTION.dead, 6: 0 })
  const [reward] = named(events(), 'reward')
  expect(reward[1]).toBe(mobXp('normal', 2, 1))
  expect(reward[2]).toBeGreaterThanOrEqual(1)
  expect(wallet.snapshot().taler).toBe(10 + reward[2])
  expect(state().xp).toBe(reward[1])
  expect(room.snapshot().players?.[account].combat).toEqual({ class: 'guardian', level: 1, xp: reward[1] })

  // The corpse stays for a moment, then the mob leaves the view; the fight is over a few seconds after the last blow.
  wait(7)
  expect(mobs.inspect(boar)).toBeUndefined()
  expect(ofType(fight.messages, 'mobs').flatMap(update => update.leave ?? [])).toContain(boar)
  expect(state()).toMatchObject({ target: null, attacking: false, fighting: false })
})

test('a key pressed during the global cooldown is reported as the next ability until its turn comes', () => {
  const { room, wait, state, events } = joined('collect', { class: 'keeper', level: 6, xp: 0 }, 50)
  room.command('a', { type: 'combat-use', slot: 1 })
  wait(.2)
  room.command('a', { type: 'combat-use', slot: 3 })
  wait(.1)
  expect(state()).toMatchObject({ queued: 3 })
  const before = events().length
  wait(3)
  expect(events().length).toBeGreaterThan(before)
  expect(state().queued).toBeUndefined()
})

test('a lucky hit opens a free heavy blow, and a pressed key is answered before the next step', () => {
  const fight = joined('collect', { class: 'guardian', level: 6, xp: 0 })
  const { room, wait, state, events } = fight
  const boar = fight.summon('bristle-boar', 9, 2.2)
  // Every hit is lucky, but none is critical or misses.
  vi.mocked(Math.random).mockReturnValue(.15)
  room.command('a', { type: 'combat-target', mob: boar, attack: true })
  wait(.3, boar)
  expect(named(events(), 'aura')).toContainEqual(['aura', 'a', 'opening'])
  expect(state().auras.map(([id]) => id)).toContain('opening')
  const resource = state().resource
  expect(resource).toBeLessThan(25)
  room.command('a', { type: 'combat-use', slot: 1 })
  expect(named(events(), 'hit').some(([, from, , ability]) => from === 'a' && ability === 'heavy-blow')).toBe(true)
  expect(state().resource).toBe(resource)
  expect(state().auras.map(([id]) => id)).not.toContain('opening')
})

test('wounds do not close during a fight and heal once it is over', () => {
  const fight = joined('collect', { class: 'guardian', level: 4, xp: 0 }, 50)
  const { room, wait, state } = fight
  const slime = fight.summon('dew-slime', 1)
  wait(1)
  // Outside a fight the character recovers.
  const rested = fight.health()
  expect(rested).toBeGreaterThan(50)
  room.command('a', { type: 'combat-target', mob: slime, attack: true })
  wait(2.5, slime)
  expect(state().fighting).toBe(true)
  const wounded = fight.health()
  wait(1.5, slime)
  expect(fight.health()).toBeLessThanOrEqual(wounded)
  // Let go of the target and step away: the slime walks home, and a while after the last blow the wounds close.
  room.command('a', { type: 'combat-target', mob: null })
  fight.stand([fight.position[0] - 40, fight.position[1], fight.position[2]])
  wait(12)
  expect(state().fighting).toBe(false)
  expect(fight.health()).toBeGreaterThan(wounded)
})

test('a hostile mob attacks on sight, and a defeated character wakes up at the start point with its belongings', () => {
  const fight = joined('collect', undefined, 30)
  const { wait, events, mobs, messages } = fight
  const troll = fight.summon('moor-troll', 8, 6)
  wait(1)
  expect(mobs.inspect(troll)).toMatchObject({ state: 'fight', target: 'a' })
  wait(14)
  expect(named(events(), 'hit').some(([, from, to]) => from === troll && to === 'a')).toBe(true)
  const back = ofType(messages, 'return').at(-1)
  expect(back).toMatchObject({ cause: 'foe' })
  // Nobody is left to fight: the troll gives up and walks home at full health.
  wait(6)
  expect(mobs.inspect(troll)?.state).not.toBe('fight')
  expect(fight.state()).toMatchObject({ target: null, fighting: false })
  expect(fight.room.snapshot().players?.[account].inventory).toEqual(new Inventory().snapshot())
})

test('a character in a menu is left alone, but a fight that began goes on', () => {
  const fight = joined('collect', { class: 'guardian', level: 6, xp: 0 })
  const { room, wait, mobs } = fight
  room.command('a', { type: 'stop' })
  const wolf = fight.summon('dusk-wolf', 3, 5)
  wait(2)
  expect(mobs.inspect(wolf)?.state).toBe('idle')
  room.command('a', { type: 'resume' })
  wait(1)
  expect(mobs.inspect(wolf)).toMatchObject({ state: 'fight', target: 'a' })
  room.command('a', { type: 'stop' })
  wait(2)
  expect(mobs.inspect(wolf)?.state).toBe('fight')
})

test('free builders have no class and stand outside every fight', () => {
  const fight = joined('free')
  const { room, wait, mobs, messages, state } = fight
  const wolf = fight.summon('dusk-wolf', 6, 4)
  wait(3)
  expect(mobs.inspect(wolf)?.state).toBe('idle')
  expect(ofType(messages, 'mobs').flatMap(update => update.enter ?? []).map(card => card.id)).toContain(wolf)
  room.command('a', { type: 'combat-class', class: 'weaver' })
  room.command('a', { type: 'combat-target', mob: wolf, attack: true })
  room.command('a', { type: 'combat-use', slot: 0, mob: wolf })
  wait(2, wolf)
  expect(ofType(messages, 'notice').at(-1)).toEqual({ type: 'notice', message: 'Eine Klasse wählst du im Survival-Modus.' })
  expect(state()).toMatchObject({ target: null, attacking: false, fighting: false })
  expect(state().class).toBeUndefined()
  expect(mobs.inspect(wolf)).toMatchObject({ state: 'idle', health: mobs.inspect(wolf)!.maxHealth })
  expect(ofType(messages, 'combat-events')).toEqual([])
})

test('enough experience raises the level: health returns, the class grows stronger and the next ability is learnt', () => {
  const fight = joined('collect', { class: 'guardian', level: 1, xp: 95 }, 60)
  const { room, wait, state, events, mobs } = fight
  const slime = fight.summon('dew-slime', 1)
  room.command('a', { type: 'combat-target', mob: slime, attack: true })
  wait(.3, slime)
  // The shield bash belongs to level 2.
  room.command('a', { type: 'combat-use', slot: 2 })
  wait(.2, slime)
  expect(named(events(), 'refuse')).toEqual([['refuse', 'Schildstoß lernst du auf Stufe 2.']])
  expect(fight.health()).toBeLessThan(100)

  mobs.wound(slime, .1)
  wait(2.5, slime)
  expect(named(events(), 'die')).toEqual([['die', slime]])
  expect(named(events(), 'reward')[0][1]).toBe(mobXp('normal', 1, 1))
  expect(named(events(), 'level')).toEqual([['level', 'a', 2]])
  expect(state()).toMatchObject({ class: 'guardian', level: 2, xp: 95 + mobXp('normal', 1, 1) - 100, maxHealth: classStats('guardian', 2).maxHealth })
  expect(fight.health()).toBe(100)
  expect(room.snapshot().players?.[account].combat).toEqual({ class: 'guardian', level: 2, xp: 20 })

  // Now the shield bash lands: it dazes its target.
  const second = fight.summon('dew-slime', 3)
  room.command('a', { type: 'combat-target', mob: second, attack: true })
  wait(2.2, second)
  expect(state().resource).toBeGreaterThanOrEqual(15)
  room.command('a', { type: 'combat-use', slot: 2 })
  wait(.2, second)
  expect(named(events(), 'hit').some(([, from, to, ability]) => from === 'a' && to === second && ability === 'shield-bash')).toBe(true)
  expect(named(events(), 'aura')).toContainEqual(['aura', second, 'dazed'])
  expect(mobs.inspect(second)!.auras).toContain('dazed')
  // A dazed mob does nothing until the effect has worn off.
  const blows = () => named(events(), 'hit').filter(([, from]) => from === second).length
  const taken = blows()
  wait(2, second)
  expect(blows()).toBe(taken)
  wait(3, second)
  expect(blows()).toBeGreaterThan(taken)
})

test('a boss fight runs through its phases: helpers, an area announced on the ground, frenzy and a rich reward', () => {
  const fight = joined('collect', { class: 'guardian', level: 12, xp: 0 })
  const { room, wait, state, events, mobs, wallet } = fight
  const boss = fight.summon('elder-boar', 8)
  wait(.6)
  // A boss attacks on sight.
  expect(mobs.inspect(boss)).toMatchObject({ state: 'fight', target: 'a', phase: -1 })
  room.command('a', { type: 'combat-target', mob: boss, attack: true })
  wait(2, boss)
  expect(named(events(), 'hit').some(([, from, to]) => from === 'a' && to === boss)).toBe(true)
  expect(named(events(), 'say')).toEqual([])

  // Below 70 % of its health it calls two boars, which join the fight at once.
  const before = new Set(mobs.present)
  mobs.wound(boss, .69)
  wait(.3, boss)
  expect(named(events(), 'say')).toEqual([['say', boss, 'Der Urkeiler ruft seine Rotte!']])
  expect(mobs.inspect(boss)).toMatchObject({ phase: 0, casting: 'call-sounder' })
  expect(named(events(), 'cast').filter(([, from]) => from === boss).at(-1)).toEqual(['cast', boss, 'call-sounder', 1.5, 'a', null])
  wait(1.6, boss)
  const helpers = mobs.present.filter(id => !before.has(id) && mobs.inspect(id)?.state === 'fight')
  expect(helpers).toHaveLength(2)
  for (const helper of helpers) expect(mobs.inspect(helper)).toMatchObject({ kind: 'bristle-boar', level: 6, target: 'a' })

  // Four seconds into the phase it winds up a blow that hits everyone around it; the circle is known for two seconds.
  wait(2.4, boss)
  const slam = named(events(), 'cast').find(([, from, ability]) => from === boss && ability === 'ground-slam')!
  expect(slam.slice(0, 5)).toEqual(['cast', boss, 'ground-slam', 2, 'a'])
  expect(slam[5]).toEqual(mobs.inspect(boss)!.position)
  expect(named(events(), 'burst')).toEqual([])
  wait(2.1, boss)
  expect(named(events(), 'burst')).toEqual([['burst', boss, 'ground-slam', slam[5]]])
  expect(named(events(), 'hit').some(([, from, to, ability]) => from === boss && to === 'a' && ability === 'ground-slam')).toBe(true)
  // The blow throws the character away from the boss, which stands to its east.
  const [push] = named(events(), 'push')
  expect(push[1]).toBeLessThan(-5)
  expect(push[2]).toBeGreaterThan(2)
  expect(Math.abs(push[3])).toBeLessThan(.1)

  // Below 30 % it goes into a frenzy for the rest of the fight.
  mobs.wound(boss, .29)
  wait(.3, boss)
  expect(named(events(), 'say').at(-1)).toEqual(['say', boss, 'Der Urkeiler gerät in Raserei!'])
  expect(mobs.inspect(boss)).toMatchObject({ phase: 1, state: 'fight' })
  expect(mobs.inspect(boss)!.auras).toContain('frenzy')
  expect(named(events(), 'aura')).toContainEqual(['aura', boss, 'frenzy'])

  // Its helpers leave with it, and whoever fought it is paid.
  mobs.wound(boss, 0)
  wait(2.5, boss)
  expect(named(events(), 'die')).toEqual([['die', boss]])
  for (const helper of helpers) expect(mobs.inspect(helper)).toBeUndefined()
  expect(named(events(), 'reward')).toEqual([['reward', mobXp('boss', 8, 12), 110, [[Item.Garnet, 2], [Item.IronIngot, 3]]]])
  expect(wallet.snapshot().taler).toBe(120)
  expect(state()).toMatchObject({ level: 12, xp: mobXp('boss', 8, 12) })
  expect(fight.health()).toBeGreaterThan(30)
  const backpack = new Inventory()
  backpack.restore(room.snapshot().players![account].inventory)
  expect(backpack.count(Item.Garnet)).toBe(2)
  expect(backpack.count(Item.IronIngot)).toBe(3)
})

test('a bounty counts the defeated boss, and handing it in pays Taler, goods and experience', () => {
  const fight = joined('collect', { class: 'guardian', level: 12, xp: 0 })
  const { room, wait, state, events, mobs, messages, wallet, quests } = fight
  expect(fight.welcome.questOffers).toContain(0)
  fight.talkTo(0)
  const greeting = ofType(messages, 'npc-dialogue').at(-1) as NpcDialogue
  expect(greeting.options).toContainEqual({ kind: 'quest', quest: 'q300', title: 'Der Schrecken der Insel: Urkeiler', state: 'available' })
  room.command('a', { type: 'quest', npc: 0, quest: 'q300', action: 'accept' })
  const accepted = ofType(messages, 'npc-quest').at(-1) as NpcQuest
  expect(accepted.quest).toMatchObject({ id: 'q300', state: 'active', reward: { taler: 230, items: [{ id: Item.Diamond, count: 1 }], xp: 880 } })
  expect(accepted.quest.objectives).toEqual([{ label: 'Besiege Urkeiler', current: 0, required: 1, mob: 'elder-boar' }])

  // Back on the open ground of the dock. A boar is not the boss: it pays experience but does not count.
  fight.stand([...fight.welcome.pose.position])
  const boar = fight.summon('bristle-boar', 2)
  room.command('a', { type: 'combat-target', mob: boar, attack: true })
  mobs.wound(boar, 0)
  wait(2.5, boar)
  expect(named(events(), 'die')).toEqual([['die', boar]])
  expect(quests.island(code, 0).record('q300')).toEqual({ status: 'active', marks: [] })

  // The boss attacks on sight; while it stood idle it would recover within moments.
  const boss = fight.summon('elder-boar', 8)
  wait(.6)
  room.command('a', { type: 'combat-target', mob: boss, attack: true })
  mobs.wound(boss, 0)
  wait(2.5, boss)
  expect(named(events(), 'die')).toContainEqual(['die', boss])
  expect(ofType(messages, 'notice').at(-1)).toEqual({ type: 'notice', message: 'Der Schrecken der Insel: Urkeiler erledigt. Kehre zu Arne zurück.' })
  expect((ofType(messages, 'quests').at(-1) as QuestTracker).quests[0]).toMatchObject({ id: 'q300', state: 'ready', objectives: [{ current: 1, required: 1 }] })
  expect(quests.island(code, 0).record('q300')).toEqual({ status: 'active', marks: [], tally: [1] })

  const earned = state().xp, purse = wallet.snapshot().taler
  fight.talkTo(0)
  room.command('a', { type: 'quest', npc: 0, quest: 'q300', action: 'complete' })
  expect((ofType(messages, 'npc-quest').at(-1) as NpcQuest).quest).toMatchObject({ id: 'q300', state: 'done' })
  expect(wallet.snapshot().taler).toBe(purse + 230)
  wait(.3)
  expect(state().xp).toBe(earned + 880)
  expect(room.snapshot().players?.[account].combat).toEqual({ class: 'guardian', level: 12, xp: earned + 880 })
  const backpack = new Inventory()
  backpack.restore(room.snapshot().players![account].inventory)
  expect(backpack.count(Item.Diamond)).toBe(1)
  expect(quests.island(code, 0).record('q300')?.status).toBe('done')
})

test('a storm strike breaks off the spell of a mob, and a charge knocks it out of step', () => {
  const fight = joined('collect', { class: 'weaver', level: 5, xp: 0 })
  const { room, wait, events } = fight
  const ember = fight.summon('emberling', 5, 7)
  wait(.2, ember)
  expect(named(events(), 'rouse')).toEqual([['rouse', ember, 'a']])
  for (let step = 0; step < 60 && !named(events(), 'cast').some(([, from]) => from === ember); step++) wait(.05, ember)
  room.command('a', { type: 'combat-use', slot: 3, mob: ember })
  wait(1.4, ember)
  expect(named(events(), 'stop')).toContainEqual(['stop', ember, 'a'])
  // The broken spell never arrives, and the mob needs a moment before the next one.
  expect(named(events(), 'hit').filter(([, from]) => from === ember)).toEqual([])

  const other = joined('collect', { class: 'guardian', level: 5, xp: 0 })
  const wolf = other.summon('dusk-wolf', 5, 9)
  other.wait(.05, wolf)
  other.room.command('a', { type: 'combat-use', slot: 3, mob: wolf })
  other.wait(.2, wolf)
  expect(named(other.events(), 'rush')).toEqual([['rush', 'a', wolf]])
  expect(named(other.events(), 'aura')).toContainEqual(['aura', wolf, 'stagger'])
  expect(other.state().resource).toBeGreaterThanOrEqual(20)
})

test('a healer sees how a companion is, heals it, and only joins a fight by helping someone who fights', () => {
  const { room, messages, wait, state, events, summon, position } = joined('collect', { class: 'keeper', level: 3, xp: 0 })
  const other = 'd'.repeat(64)
  room.join('b', { name: 'Ben', avatar: 'runa' }, () => {}, other, { wallet: new Wallet({ taler: 0 }), achievementGlobal: new AchievementProgress(), quests: new QuestJournal() })
  room.input('b', { type: 'input', pose: { position: [position[0] + 2, position[1], position[2]], yaw: -Math.PI / 2, pitch: 0 }, item: Block.Stone, slot: 0,
    motion: 'Idle', target: null, mine: false, place: false, force: false })
  wait(.3)
  const allies = () => ofType(messages, 'allies').at(-1)?.allies
  expect(allies()).toEqual([['b', 'wanderer', 1, 100, false]])
  const ben = (room as unknown as { members: Map<string, { session: { offshore: { health: number } } }> }).members.get('b')!.session.offshore
  ben.health = 30
  room.command('a', { type: 'combat-use', slot: 1, ally: 'b' })
  wait(2.2)
  expect(named(events(), 'mend').map(([, to]) => to)).toEqual(['b'])
  expect(allies()?.[0][3]).toBeGreaterThan(30)
  expect(state().fighting).toBe(false)
  // Ben attacks a peaceful mob; the next help makes it the healer's fight too.
  room.command('b', { type: 'combat-target', mob: summon('mossling', 5, 4), attack: true })
  wait(.5)
  expect(allies()?.[0][4]).toBe(true)
  expect(state().fighting).toBe(false)
  ben.health = 30
  room.command('a', { type: 'combat-use', slot: 1, ally: 'b' })
  wait(2.2)
  expect(state().fighting).toBe(true)
})

test.each(['bristle-boar', 'elder-boar'] as const)('everyone near hears that a %s turns to the guardian who charges in', kind => {
  const { room, wait, events, summon, mobs, position: [x, y, z] } = joined('collect', { class: 'keeper', level: 8, xp: 0 })
  const mob = summon(kind, 8, 9)
  room.join('b', { name: 'Ben', avatar: 'runa' }, () => {}, 'd'.repeat(64), { wallet: new Wallet({ taler: 0 }), achievementGlobal: new AchievementProgress(), quests: new QuestJournal() })
  room.command('b', { type: 'combat-class', class: 'guardian' })
  const { members, foe } = room as unknown as { members: Map<string, unknown>; foe(member: unknown): MobFoe }
  mobs.grantXp(foe.call(room, members.get('b')), 20_000)
  room.command('a', { type: 'combat-target', mob, attack: true })
  for (let step = 0; step < 80 && !named(events(), 'turn').length; step++) wait(.05, mob)
  expect(named(events(), 'turn')).toEqual([['turn', mob, 'a', null]])
  room.input('b', { type: 'input', pose: { position: [x, y, z + 1], yaw: -Math.PI / 2, pitch: 0 }, item: Block.Stone, slot: 0, motion: 'Idle', target: null,
    mine: false, place: false, force: false })
  room.command('b', { type: 'combat-use', slot: 3, mob })
  wait(1.5, mob)
  expect(named(events(), 'turn')[1]).toEqual(['turn', mob, 'b', 'a'])
})
