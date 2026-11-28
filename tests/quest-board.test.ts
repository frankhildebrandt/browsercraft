import { expect, test } from 'vitest'
import { planNpcs } from '../src/game/npcs/npc-census'
import type { NpcSettlement } from '../src/game/npcs/npc-census'
import type { NpcRole } from '../src/game/npcs/npc-roles'
import { planQuests, questPlaces } from '../src/game/quests/quest-board'
import type { QuestPlace } from '../src/game/quests/quest-context'
import { deliveryReward } from '../src/game/quests/quest-deliveries'
import { itemInfo } from '../src/items/catalog'
import { Terrain } from '../src/world/terrain'

const roles: NpcRole[] = ['harbormaster', 'innkeeper', 'villager', 'potter', 'warden', 'forester', 'merchant', 'stargazer', 'curio', 'baker']
const village: NpcSettlement = { name: 'Dorf', budget: roles.length,
  sites: roles.map((role, index) => ({ role, at: [index * 12, 40, index * 9], workspots: [] })) }
const residents = planNpcs('Auftrag', 'temperate', [village])
const places: QuestPlace[] = [{ name: 'Alter Leuchtturm', at: [150, 44, 20] }, { name: 'Steinkreis', at: [-60, 52, 90] }]

test('quests are drawn per island seed: the same island always has the same quests', () => {
  expect(planQuests('Auftrag', 'temperate', residents, places)).toEqual(planQuests('Auftrag', 'temperate', residents, places))
  const titles = (seed: string) => planQuests(seed, 'temperate', residents, places).map(quest => quest.id).join()
  expect(new Set(['A', 'B', 'C', 'D', 'E'].map(titles)).size).toBeGreaterThan(1)
})

test('every quest belongs to one resident, the harbormaster always has one and each pays a reward', () => {
  const quests = planQuests('Auftrag', 'temperate', residents, places)
  expect(quests.find(quest => quest.giver === 0)).toBeDefined()
  expect(new Set(quests.map(quest => quest.giver)).size).toBe(quests.length)
  expect(quests.length).toBeGreaterThan(3)
  for (const quest of quests) {
    expect(quest.id).toBe(`q${quest.giver}`)
    expect(quest.objectives.length).toBeGreaterThan(0)
    expect(quest.reward.taler).toBeGreaterThan(0)
    expect(quest.offer.length).toBeGreaterThan(20)
  }
})

test('the role decides the kind of quest: wanderers send players out, crafts ask for goods worth more than they sell for', () => {
  const quests = planQuests('Auftrag', 'temperate', residents, places)
  const kind = (role: NpcRole) => quests.find(quest => residents[quest.giver].role === role)?.objectives[0].kind
  expect(kind('harbormaster')).toBe('visit')
  for (const quest of quests.filter(quest => quest.objectives[0].kind === 'deliver')) {
    const [goal] = quest.objectives
    if (goal.kind !== 'deliver') continue
    expect(itemInfo(goal.item)).toBeDefined()
    expect(quest.reward.taler).toBe(deliveryReward(goal.item, goal.count))
    expect(quest.title).not.toBe('')
  }
  for (const quest of quests) {
    const [goal] = quest.objectives
    if (goal.kind === 'errand') expect(goal.npc).not.toBe(quest.giver)
    if (goal.kind === 'visit') expect(places.map(place => place.name)).toContain(goal.place)
  }
})

test('without sights the wanderers ask players to pass on a word instead', () => {
  const quests = planQuests('Auftrag', 'temperate', residents, [])
  expect(quests.find(quest => quest.giver === 0)?.objectives[0]).toMatchObject({ kind: 'errand' })
  expect(quests.some(quest => quest.objectives[0].kind === 'visit')).toBe(false)
})

test('the sights of a generated island are its landmarks above ground', () => {
  const terrain = new Terrain('urban:Quartier 0~normal', undefined, 512, 'square', 'urban')
  const sights = questPlaces(terrain)
  expect(sights.length).toBeGreaterThan(0)
  for (const { name } of sights) expect(terrain.prefabs.some(({ design }) => design.name === name && design.landmark)).toBe(true)
})
