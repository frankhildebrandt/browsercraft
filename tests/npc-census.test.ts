import { expect, test } from 'vitest'
import { decodeAppearance } from '../src/characters/appearance'
import { MAX_NPCS, planNpcs } from '../src/game/npcs/npc-census'
import type { NpcSettlement } from '../src/game/npcs/npc-census'
import { npcSettlements } from '../src/game/npcs/npc-sites'
import { Terrain } from '../src/world/terrain'

const dock: NpcSettlement = { name: 'Bootssteg', budget: 2, sites: [{ kind: 'harbor', at: [2, 33, 150] }, { kind: 'pier', at: [-1, 33, 154] }] }
const town = (name: string, budget: number): NpcSettlement => ({ name, budget, sites: [
  { kind: 'street', at: [10, 40, 10] }, { kind: 'square', at: [0, 40, 0] }, { kind: 'inn', at: [20, 40, 0] }, { kind: 'market', at: [0, 40, 20] },
] })

test('the dock always gets a harbormaster and a fisher, and squares, markets and inns come before streets', () => {
  const npcs = planNpcs('Kiesel', 'temperate', [dock, town('Hauptort', 3)])
  expect(npcs.map(npc => npc.role)).toEqual(['harbormaster', 'fisher', 'villager', expect.stringMatching(/^(grocer|builder)$/), 'innkeeper'])
  expect(npcs.map(npc => npc.site)).toEqual(['harbor', 'pier', 'square', 'market', 'inn'])
  expect(npcs.map(npc => npc.id)).toEqual([0, 1, 2, 3, 4])
})

test('market stalls alternate between a grocer and a builder, bazaars have a curiosity dealer', () => {
  const markets: NpcSettlement = { name: 'Markt', budget: 4, sites: [
    { kind: 'market', at: [0, 40, 0] }, { kind: 'market', at: [9, 40, 0] }, { kind: 'bazaar', at: [20, 40, 0] }, { kind: 'stall', at: [30, 40, 0] },
  ] }
  const npcs = planNpcs('Kiesel', 'temperate', [markets])
  const roles = (site: string) => npcs.filter(npc => npc.site === site).map(npc => npc.role).sort()
  expect(roles('market')).toEqual(['builder', 'grocer'])
  expect(roles('bazaar')).toEqual(['curio'])
  expect(roles('stall')).toEqual(['merchant'])
})

test('the census is deterministic per seed and varies between islands', () => {
  const settlements = [dock, town('Hauptort', 3)]
  expect(planNpcs('Kiesel', 'temperate', settlements)).toEqual(planNpcs('Kiesel', 'temperate', settlements))
  const names = (seed: string) => planNpcs(seed, 'temperate', settlements).map(npc => npc.name).join()
  expect(names('Kiesel')).not.toBe(names('Muschel'))
})

test('names on one island are unique, match the figure and look like German first names', () => {
  const settlements = [dock, ...Array.from({ length: 6 }, (_, index) => town(`Nebenort ${index}`, 3))]
  const npcs = planNpcs('Fernweh', 'urban', settlements)
  expect(npcs).toHaveLength(MAX_NPCS)
  expect(new Set(npcs.map(npc => npc.name)).size).toBe(npcs.length)
  for (const npc of npcs) {
    expect(npc.name).toMatch(/^[A-ZÄÖÜ][a-zäöüß]+$/u)
    expect(decodeAppearance(npc.avatar)).toBeDefined()
  }
  const presentations = new Set(npcs.map(npc => decodeAppearance(npc.avatar)!.features.presentation))
  expect(presentations.size).toBe(2)
})

test('a settlement with fewer sites than its budget shares a site between neighbours', () => {
  const lonely: NpcSettlement = { name: 'Hof', budget: 2, sites: [{ kind: 'farm', at: [40, 50, 40] }] }
  const [first, second] = planNpcs('Acker', 'hafermark', [lonely])
  expect(first.role).toBe('farmer')
  expect(second.anchor).not.toEqual(first.anchor)
  expect(Math.hypot(second.anchor[0] - first.anchor[0], second.anchor[2] - first.anchor[2])).toBeLessThan(4)
})

test('a generated town island seats NPCs at the dock and in front of its public buildings', () => {
  const terrain = new Terrain('urban:Quartier 0~normal', undefined, 512, 'square', 'urban')
  const settlements = npcSettlements(terrain)
  expect(settlements[0]).toMatchObject({ name: 'Bootssteg', budget: 3 })
  const capital = settlements.find(settlement => settlement.name === 'Hauptort')!
  expect(capital.budget).toBe(3)
  expect(capital.sites.map(site => site.kind)).toEqual(expect.arrayContaining(['square', 'market', 'inn', 'bakery']))
  const npcs = planNpcs('urban:Quartier 0~normal', terrain.biome, settlements)
  expect(npcs[2]).toMatchObject({ site: 'stall', role: 'merchant' })
  expect(npcs.filter(npc => npc.site !== 'harbor' && npc.site !== 'pier' && npc.site !== 'stall')).toHaveLength(3)
  const [x, , z] = terrain.dock.position
  expect(Math.hypot(npcs[0].anchor[0] - x, npcs[0].anchor[2] - z)).toBeLessThan(10)
})
