import { expect, test } from 'vitest'
import { QuestDesk } from '../server/npc-quests'
import type { NpcQuester } from '../server/npc-quests'
import { species } from '../src/game/combat/bestiary'
import type { MobKind } from '../src/game/combat/bestiary'
import type { Wildlife } from '../src/game/combat/mob-camps'
import { Inventory } from '../src/game/inventory'
import { planNpcs } from '../src/game/npcs/npc-census'
import type { NpcProfile, NpcSettlement } from '../src/game/npcs/npc-census'
import type { NpcRole } from '../src/game/npcs/npc-roles'
import { planQuests } from '../src/game/quests/quest-board'
import { huntQuests } from '../src/game/quests/quest-hunts'
import { QuestJournal } from '../src/game/quests/quest-log'
import { questView } from '../src/game/quests/quest-progress'
import type { QuestDefinition } from '../src/game/quests/quest-types'
import type { QuestTracker, ServerMessage } from '../src/multiplayer/protocol'
import { Item } from '../src/world/block-ids'

/** A village with `count` residents of every role in `roles`. */
function villagers(roles: readonly NpcRole[], count = 1): NpcProfile[] {
  const sites = roles.flatMap(role => Array.from({ length: count }, (_, index) => ({ role, at: [index * 9, 40, 0] as [number, number, number], workspots: [] })))
  const village: NpcSettlement = { name: 'Dorf', budget: sites.length, sites }
  return planNpcs('Jagd', 'temperate', [village])
}

const woods: Wildlife = { common: ['mossling', 'bristle-boar', 'dusk-wolf'], elite: 'moor-troll', boss: 'elder-boar' }
const slay = (quest: QuestDefinition) => {
  const [objective] = quest.objectives
  if (objective.kind !== 'slay') throw new Error(`${quest.id} ist keine Jagd`)
  return objective
}

test('residents whose work the wildlife disturbs ask for a number of one species that lives around them', () => {
  const residents = villagers(['forester', 'farmer', 'fisher', 'miner', 'gardener', 'warden'], 8)
  const hunts = huntQuests('Jagd', residents, () => ({ common: woods.common }))
  // Most of them have a hunt, but not everyone.
  expect(hunts.length).toBeGreaterThan(residents.length * .6)
  expect(hunts.length).toBeLessThan(residents.length)
  expect(new Set(hunts.map(quest => quest.id)).size).toBe(hunts.length)
  const hunted = new Set<MobKind>()
  for (const quest of hunts) {
    const giver = residents[quest.giver]
    expect(quest.id).toBe(`q${200 + giver.id}`)
    expect(quest.objectives).toHaveLength(1)
    const { mob, count, name } = slay(quest)
    hunted.add(mob)
    const { plural, levels: [, high] } = species(mob)
    expect(count).toBeGreaterThanOrEqual(3)
    expect(count).toBeLessThanOrEqual(6)
    expect(name).toBe(`${count} ${plural}`)
    expect(quest.title).toBe(`Jagd auf ${plural}`)
    expect(quest.offer).toContain(plural)
    expect(quest.offer).toContain(String(count))
    expect(`${quest.offer}${quest.reminder}${quest.thanks}`).not.toMatch(/[{}]/)
    // Stronger and more numerous prey pays better, in Taler and in experience.
    expect(quest.reward).toEqual({ taler: count * (3 + high), items: [], xp: count * (14 + 6 * high) })
  }
  // Nobody is sent after animals that only run away.
  expect([...hunted].sort()).toEqual(['bristle-boar', 'dusk-wolf'])
})

test('only residents with a reason hand out hunts, and only where something lives that fights back', () => {
  const idle = villagers(['harbormaster', 'merchant', 'villager', 'innkeeper', 'baker', 'potter', 'stargazer'], 3)
  expect(huntQuests('Jagd', idle, () => ({ common: woods.common }))).toEqual([])
  const foresters = villagers(['forester'], 12)
  expect(huntQuests('Jagd', foresters, () => ({ common: ['mossling'] }))).toEqual([])
  expect(huntQuests('Jagd', foresters, () => ({ common: [] }))).toEqual([])
  // Each resident is asked about its own surroundings.
  const asked: number[] = []
  const hunts = huntQuests('Jagd', foresters, resident => {
    asked.push(resident.id)
    return { common: resident.id % 2 ? ['thorn-beetle'] : ['tide-crab'] }
  })
  expect(hunts.length).toBeGreaterThan(4)
  for (const quest of hunts) expect(slay(quest).mob).toBe(quest.giver % 2 ? 'thorn-beetle' : 'tide-crab')
  expect(new Set(asked).size).toBeGreaterThan(4)
})

test('hunts are drawn per island seed: the same island always has the same hunts', () => {
  const residents = villagers(['forester', 'farmer', 'warden'], 6)
  const plan = (seed: string) => huntQuests(seed, residents, () => woods)
  expect(plan('Jagd')).toEqual(plan('Jagd'))
  const signature = (seed: string) => plan(seed).map(quest => `${quest.id}:${slay(quest).mob}:${slay(quest).count}`).join()
  expect(new Set(['A', 'B', 'C', 'D', 'E'].map(signature)).size).toBeGreaterThan(1)
})

test('a bounty is out for the elite and for the boss that live around the island', () => {
  const residents = villagers(['harbormaster', 'merchant', 'warden'])
  const herald = residents.find(resident => resident.role === 'harbormaster')!, sheriff = residents.find(resident => resident.role === 'warden')!
  const bounties = huntQuests('Jagd', residents, () => ({ common: [], elite: 'moor-troll', boss: 'elder-boar' })).filter(quest => quest.id.startsWith('q3'))
  expect(bounties.map(quest => quest.id)).toEqual(['q301', 'q300'])
  const [elite, boss] = bounties
  expect(elite).toMatchObject({ giver: sheriff.id, title: 'Kopfgeld: Moorschrat', objectives: [{ kind: 'slay', mob: 'moor-troll', name: 'Moorschrat', count: 1 }] })
  expect(elite.reward).toEqual({ taler: 40 + 6 * 8, items: [{ id: Item.Crystal, count: 2 }], xp: 90 + 30 * 8 })
  expect(boss).toMatchObject({ giver: herald.id, title: 'Der Schrecken der Insel: Urkeiler', objectives: [{ kind: 'slay', mob: 'elder-boar', name: 'Urkeiler', count: 1 }] })
  expect(boss.reward).toEqual({ taler: 150 + 10 * 8, items: [{ id: Item.Diamond, count: 1 }], xp: 400 + 60 * 8 })
  // The boss pays far more than any hunt, and the giver warns the player.
  expect(boss.reward.xp).toBeGreaterThan(elite.reward.xp! * 2)
  expect(boss.offer).toMatch(/Gefährten/)

  // Without a warden the harbormaster hands out both, and where nothing dangerous lives there is no bounty.
  const small = villagers(['harbormaster', 'merchant'])
  expect(huntQuests('Jagd', small, () => woods).filter(quest => quest.id.startsWith('q3')).map(quest => quest.giver)).toEqual([0, 0])
  expect(huntQuests('Jagd', small, () => ({ common: ['dusk-wolf'] }))).toEqual([])
  // What each of them knows of decides: the warden of the elite, the harbormaster of the boss.
  const told = huntQuests('Jagd', residents, resident => resident.role === 'warden' ? { common: [], boss: 'reef-queen' } : { common: [], elite: 'frost-maul' })
  expect(told).toEqual([])
})

test('the quests of an island include the hunts once its wildlife is known', () => {
  const residents = villagers(['harbormaster', 'forester', 'farmer', 'warden', 'gardener', 'miner'], 2)
  const plain = planQuests('Jagd', 'temperate', residents, [])
  const withHunts = planQuests('Jagd', 'temperate', residents, [], [], () => woods)
  expect(withHunts.slice(0, plain.length)).toEqual(plain)
  const added = withHunts.slice(plain.length)
  expect(added).toEqual(huntQuests('Jagd', residents, () => woods))
  expect(added.length).toBeGreaterThan(3)
  expect(new Set(withHunts.map(quest => quest.id)).size).toBe(withHunts.length)
  for (const quest of withHunts) expect(quest.id).toMatch(/^q\d{1,3}$/)
})

const hunt: QuestDefinition = {
  id: 'q205', giver: 5, title: 'Jagd auf Borstenkeiler', offer: 'Besiegst du 3 von ihnen?', reminder: 'Sind es schon weniger?', thanks: 'Hab Dank!',
  objectives: [{ kind: 'slay', mob: 'bristle-boar', name: '3 Borstenkeiler', count: 3 }], reward: { taler: 24, items: [], xp: 132 },
}

function quester() {
  const journal = new QuestJournal()
  const earned = { taler: 0, xp: 0, changes: 0 }
  const who: NpcQuester = { log: journal.island('H234567', 0), inventory: new Inventory(),
    purse: { credit: amount => { earned.taler += amount; return true } }, changed: () => { earned.changes++ }, gainXp: amount => { earned.xp += amount } }
  return { journal, earned, who }
}

const tracked = (messages: readonly ServerMessage[]) => messages.find((message): message is QuestTracker => message.type === 'quests')

test('a hunt counts every defeated mob of its species until the number is reached', () => {
  const { journal, who } = quester()
  const desk = new QuestDesk([hunt], () => 'Gustav')
  // Before the hunt is taken on nothing counts.
  expect(desk.slain('bristle-boar', who)).toEqual([])
  expect(desk.act({ type: 'quest', npc: 5, quest: 'q205', action: 'accept' }, who)).toHaveLength(2)
  expect(questView(hunt, 'Gustav', who.log.record('q205'), who.inventory)).toMatchObject({
    state: 'active', text: 'Sind es schon weniger?', objectives: [{ label: 'Besiege 3 Borstenkeiler', current: 0, required: 3 }], reward: { xp: 132 } })

  // Other species leave the hunt as it is.
  expect(desk.slain('dusk-wolf', who)).toEqual([])
  const first = desk.slain('bristle-boar', who)
  expect(first).toHaveLength(1)
  expect(tracked(first)?.quests[0]).toMatchObject({ id: 'q205', state: 'active', objectives: [{ current: 1, required: 3 }] })
  expect(tracked(desk.slain('bristle-boar', who))?.quests[0].objectives[0].current).toBe(2)
  const last = desk.slain('bristle-boar', who)
  expect(last[0]).toEqual({ type: 'notice', message: 'Jagd auf Borstenkeiler erledigt. Kehre zu Gustav zurück.' })
  expect(tracked(last)?.quests[0]).toMatchObject({ state: 'ready', objectives: [{ current: 3, required: 3 }] })
  // More of them do not count any further.
  expect(desk.slain('bristle-boar', who)).toEqual([])
  expect(who.log.record('q205')).toEqual({ status: 'active', marks: [], tally: [3] })

  // The count survives saving and loading the journal.
  const loaded = new QuestJournal(JSON.parse(JSON.stringify(journal.snapshot())))
  expect(loaded.island('H234567', 0).record('q205')).toEqual({ status: 'active', marks: [], tally: [3] })
})

test('handing in a hunt pays its Taler and its experience once', () => {
  const { earned, who } = quester()
  const desk = new QuestDesk([hunt], () => 'Gustav')
  desk.act({ type: 'quest', npc: 5, quest: 'q205', action: 'accept' }, who)
  // Not before the last of them is defeated.
  desk.slain('bristle-boar', who)
  const [refusal] = desk.act({ type: 'quest', npc: 5, quest: 'q205', action: 'complete' }, who)
  expect(refusal).toEqual({ type: 'notice', message: 'Dieser Auftrag ist noch nicht erledigt.' })
  expect(earned).toEqual({ taler: 0, xp: 0, changes: 0 })
  desk.slain('bristle-boar', who)
  desk.slain('bristle-boar', who)
  const [answer] = desk.act({ type: 'quest', npc: 5, quest: 'q205', action: 'complete' }, who)
  expect(answer).toMatchObject({ type: 'npc-quest', quest: { state: 'done', text: 'Hab Dank!' } })
  expect(earned).toEqual({ taler: 24, xp: 132, changes: 1 })
  desk.act({ type: 'quest', npc: 5, quest: 'q205', action: 'complete' }, who)
  expect(earned).toEqual({ taler: 24, xp: 132, changes: 1 })
  expect(desk.slain('bristle-boar', who)).toEqual([])
})

test('a given-up hunt starts from nothing when it is taken on again, and broken counts are not trusted', () => {
  const { who } = quester()
  const desk = new QuestDesk([hunt], () => 'Gustav')
  desk.act({ type: 'quest', npc: 5, quest: 'q205', action: 'accept' }, who)
  desk.slain('bristle-boar', who)
  desk.act({ type: 'quest', npc: 5, quest: 'q205', action: 'abandon' }, who)
  expect(desk.slain('bristle-boar', who)).toEqual([])
  desk.act({ type: 'quest', npc: 5, quest: 'q205', action: 'accept' }, who)
  expect(tracked(desk.slain('bristle-boar', who))?.quests[0].objectives[0].current).toBe(1)

  const broken = new QuestJournal({ H234567: { revision: 0, quests: {
    q205: { status: 'active', marks: [], tally: [2.5, -1, 'x', 12, 1e9] }, q206: { status: 'active', marks: [], tally: 'viele' },
    q207: { status: 'active', marks: [], tally: [0, 0] } } } }).island('H234567', 0)
  expect(broken.record('q205')).toEqual({ status: 'active', marks: [], tally: [0, 0, 0, 12, 0] })
  expect(broken.record('q206')).toEqual({ status: 'active', marks: [] })
  expect(broken.record('q207')).toEqual({ status: 'active', marks: [] })
  // A count never passes its goal.
  expect(broken.count('q205', 3, 12)).toBeUndefined()
  expect(broken.count('q205', 3, 13)).toBe(13)
  expect(broken.count('q999', 0, 3)).toBeUndefined()
})
