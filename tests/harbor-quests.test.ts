import { expect, test } from 'vitest'
import { QuestDesk } from '../server/npc-quests'
import { Inventory } from '../src/game/inventory'
import { planNpcs } from '../src/game/npcs/npc-census'
import { planQuests } from '../src/game/quests/quest-board'
import type { QuestPlace } from '../src/game/quests/quest-context'
import { QuestJournal } from '../src/game/quests/quest-log'
import { Block, Item } from '../src/world/block-ids'

const dock = planNpcs('Ausfahrt', 'temperate', [{ name: 'Hafen', budget: 3, sites: [
  { role: 'harbormaster', at: [0, 24, 0], workspots: [] },
  { role: 'fisher', at: [1, 24, 0], workspots: [] },
  { role: 'merchant', at: [2, 24, 0], workspots: [] },
] }])
const sights: QuestPlace[] = [
  { name: 'Kap', at: [73, 49, 0], entrance: [55, 41, 0] },
  { name: 'Bucht', at: [0, 24, -64] },
]
const plan = (places: QuestPlace[], seed = 'Ausfahrt') => planQuests(seed, 'temperate', dock, places, [],
  () => ({ common: ['mossling', 'bristle-boar'] })).filter(quest => quest.id.startsWith('q4'))

function fixture(places = sights) {
  const quests = plan(places)
  const desk = new QuestDesk(quests, () => 'Kaja')
  const journal = new QuestJournal()
  const player = { log: journal.island('A234567', 0), inventory: new Inventory(), purse: { credit: () => true }, changed() {} }
  const act = (quest: string, action: 'accept' | 'complete') => desk.act({ type: 'quest', npc: 0, quest, action }, player)
  const reload = () => { player.log = new QuestJournal(JSON.parse(JSON.stringify(journal.snapshot()))).island('A234567', 0) }
  function unlock() {
    player.log.accept('q0')
    player.log.complete('q0')
    act('q400', 'accept')
    desk.deliverErrands(1, player)
    player.inventory.add(Item.BerryLeather, 1)
    act('q400', 'complete')
  }
  return { desk, player, act, unlock, reload }
}

test('the first dock job opens a regional delivery and greeting, then two independent routes', () => {
  const { desk, player, act } = fixture()
  expect(desk.options(0, player)).toEqual([])
  expect(act('q400', 'accept')).toEqual([])
  player.log.accept('q0')
  player.log.complete('q0')
  expect(desk.options(0, player)).toEqual([expect.objectContaining({ quest: 'q400' })])
  expect(act('q401', 'accept')).toEqual([])
  act('q400', 'accept')
  player.inventory.add(Item.BerryLeather, 1)
  expect(act('q400', 'complete')[0]).toMatchObject({ type: 'notice' })
  expect(player.inventory.count(Item.BerryLeather)).toBe(1)
  expect(desk.deliverErrands(1, player)).toContain('aus')
  act('q400', 'complete')
  expect(player.inventory.count(Item.BerryLeather)).toBe(0)
  expect(player.inventory.count(Block.Torch)).toBe(4)
  expect(desk.options(0, player).map(entry => entry.kind === 'quest' && entry.quest)).toEqual(['q401', 'q402'])
  expect(plan(sights)).toEqual(plan(sights))
  expect(new Set(['A', 'B', 'C', 'D', 'E'].map(seed => plan(sights, seed)[0].offer)).size).toBeGreaterThan(1)
})

test('either landmark can come first, and only reaching both after a reload prompts a return', () => {
  const { desk, player, act, unlock, reload } = fixture()
  unlock()
  act('q401', 'accept')
  const early = desk.explore(sights[0].entrance!, player)
  expect(early[0]).toEqual({ type: 'notice', message: 'Kap (55 Blöcke vom Steg nach Osten) erreicht.' })
  reload()
  expect(desk.explore(sights[0].entrance!, player)).toEqual([])
  expect(desk.explore(sights[1].at, player)[0]).toMatchObject({ message: expect.stringContaining('Kehre zu Kaja zurück') })
  act('q401', 'complete')
  expect(player.inventory.count(Item.BerryLeather)).toBe(2)
})

test('the patrol counts only local non-passive species and keeps kills when passing on the greeting', () => {
  const { desk, player, act, unlock, reload } = fixture([])
  unlock()
  act('q402', 'accept')
  expect(desk.slain('mossling', player)).toEqual([])
  desk.slain('bristle-boar', player)
  desk.deliverErrands(2, player)
  reload()
  const [hunt, message] = desk.tracker(player).quests[0].objectives
  expect(hunt.current).toBe(1)
  expect(message.current).toBe(1)
  for (let i = 1; i < hunt.required; i++) desk.slain('bristle-boar', player)
  act('q402', 'complete')
  act('q402', 'complete')
  expect(player.inventory.count(Item.Crystal)).toBe(1)
})

test('missing or nearby landmarks and missing prey leave only achievable objectives', () => {
  const quiet = planQuests('Still', 'temperate', dock, [], [], () => ({ common: ['mossling'] }))
  expect(quiet.filter(quest => quest.id.startsWith('q4')).map(quest => quest.id)).toEqual(['q400'])
  const only = plan([sights[0], { name: 'Steg', at: [2, 24, 0] }]).find(quest => quest.id === 'q401')!
  expect(only.objectives).toMatchObject([{ kind: 'visit', at: sights[0].entrance }, { kind: 'deliver', item: Block.Torch }])
  const { desk, player, act, unlock } = fixture([])
  unlock()
  act('q402', 'accept')
  const [goal] = desk.tracker(player).quests[0].objectives
  for (let i = 1; i < goal.required; i++) desk.slain('bristle-boar', player)
  expect(desk.slain('bristle-boar', player)[0]).toEqual({ type: 'notice', message: goal.label.slice('Besiege '.length) + ' besiegt.' })
  expect(desk.tracker(player).quests[0].state).toBe('active')
})
