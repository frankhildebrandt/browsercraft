import { expect, test } from 'vitest'
import { QuestDesk } from '../server/npc-quests'
import { Inventory } from '../src/game/inventory'
import { biomeLore } from '../src/game/npcs/lore/biomes'
import { planNpcs } from '../src/game/npcs/npc-census'
import { npcSettlements } from '../src/game/npcs/npc-sites'
import { loreQuests } from '../src/game/quests/lore-quests'
import { lorePlaces, planQuests, questPlaces } from '../src/game/quests/quest-board'
import type { QuestPlace } from '../src/game/quests/quest-context'
import { QuestJournal } from '../src/game/quests/quest-log'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import { validIslandBiome } from '../src/world/biomes'
import { Terrain } from '../src/world/terrain'

test('every book points to authored, placed-by-generator landmarks in its own biome', () => {
  for (const [biome, history] of Object.entries(biomeLore)) {
    if (!validIslandBiome(biome)) throw new Error(biome)
    const sites = [...islandPrefabCatalog.signaturesFor(biome), ...islandPrefabCatalog.regionalFor(biome)]
    expect(history.book.pages.length).toBeGreaterThan(1)
    expect(new Set(history.quests.map(entry => entry.id)).size).toBe(history.quests.length)
    for (const entry of history.quests) {
      expect(sites.find(design => design.id === entry.prefab)?.lore.stories[0], entry.prefab).toBeTruthy()
    }
  }
})

test.each(['reich', 'vereinzelt'])('the harbormaster offers Sila’s visit only with a real house on the %s island', density => {
  const seed = `sonnengeoden:Wanderstunde 0~${density}`
  const terrain = new Terrain(seed, undefined, 768, 'oval')
  const residents = planNpcs(seed, terrain.biome, npcSettlements(terrain))
  const quests = planQuests(seed, terrain.biome, residents, questPlaces(terrain), lorePlaces(terrain))
  const house = terrain.prefabs.find(site => site.design.id === 'shadow-dial')
  const visit = quests.find(quest => quest.id === 'q102')
  if (density === 'vereinzelt') {
    expect(house).toBeUndefined()
    expect(visit).toBeUndefined()
    return
  }
  expect(house?.configuration.has('Zugang')).toBe(true)
  expect(visit).toMatchObject({
    giver: residents.find(npc => npc.role === 'harbormaster')!.id,
    objectives: [{ kind: 'visit', at: house!.accessPoints[0].at, place: house!.design.name }],
    thanks: house!.design.lore.stories[0],
  })
})

test('a chapter requires its actual site, and the next chapter requires both sites and a hand-in by that player', () => {
  const history = biomeLore.perlenlagune
  const sites: QuestPlace[] = history.quests.map((entry, index) => ({
    name: entry.title, prefab: entry.prefab, at: [index * 100, 20, 0], stories: ['Ein Zeugnis vom Fundort.'],
  }))
  const [first, second] = history.quests
  expect(loreQuests(history, [sites[1]], 0)).toEqual([])
  expect(loreQuests(history, [sites[0]], 0).map(quest => quest.id)).toEqual([first.id])
  const desk = new QuestDesk(loreQuests(history, sites, 0), () => 'Ada')
  const journal = new QuestJournal()
  const player = { log: journal.island('LAGUNE', 0), inventory: new Inventory(), purse: { credit: () => true }, changed() {} }
  const act = (quest: string, action: 'accept' | 'complete') => desk.act({ type: 'quest', npc: 0, quest, action }, player)
  expect(desk.options(0, player).map(option => option.kind === 'quest' && option.quest)).toEqual([first.id])
  act(first.id, 'accept')
  expect(desk.tracker(player).offers).toEqual([])
  desk.explore(sites[0].at, player)
  expect(act(second.id, 'accept')).toEqual([])
  act(first.id, 'complete')
  expect(desk.tracker(player).offers).toEqual([0])
  const restored = { ...player, log: new QuestJournal(journal.snapshot()).island('LAGUNE', 0) }
  expect(desk.options(0, restored)).toEqual([expect.objectContaining({ quest: second.id, state: 'available' })])
  const visitor = { ...player, log: new QuestJournal().island('LAGUNE', 0) }
  expect(desk.options(0, visitor)).toEqual([expect.objectContaining({ quest: first.id })])
})
