import { expect, test } from 'vitest'
import { decodeAppearance } from '../src/characters/appearance'
import { MAX_NPCS, planNpcs } from '../src/game/npcs/npc-census'
import type { NpcSettlement, NpcSite } from '../src/game/npcs/npc-census'
import type { NpcRole } from '../src/game/npcs/npc-roles'
import { npcRoles } from '../src/game/npcs/npc-roles'
import { npcSettlements } from '../src/game/npcs/npc-sites'
import { Block } from '../src/world/block-ids'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { Terrain } from '../src/world/terrain'
import type { Terrain as TerrainType } from '../src/world/terrain'

/** The sites of one prefab standing alone beside a dock far away. */
function npcSettlementsOf(prefab: IslandPrefab) {
  const terrain = { prefabs: [prefab], secretPassages: [], dock: { position: [500, 40, 500] } } as unknown as TerrainType
  return npcSettlements(terrain).slice(1).flatMap(settlement => settlement.sites)
}

const site = (role: NpcRole, x: number, z: number): NpcSite => ({ role, at: [x, 40, z], workspots: [] })
const dock: NpcSettlement = { name: 'Bootssteg', budget: 2, sites: [site('harbormaster', 2, 150), site('fisher', -1, 154)] }
const town = (name: string, budget: number): NpcSettlement => ({ name, budget, sites: [
  site('villager', 10, 10), site('villager', 0, 0), site('innkeeper', 20, 0), site('grocer', 0, 20),
] })

test('a settlement seats its liveliest residents first, one of each role before a second of any', () => {
  const npcs = planNpcs('Kiesel', 'temperate', [dock, town('Hauptort', 3)])
  expect(npcs.map(npc => npc.role)).toEqual(['harbormaster', 'fisher', 'grocer', 'innkeeper', 'villager'])
  expect(npcs.map(npc => npc.id)).toEqual([0, 1, 2, 3, 4])
})

test('the census is deterministic per seed and varies between islands', () => {
  const settlements = [dock, town('Hauptort', 3)]
  expect(planNpcs('Kiesel', 'temperate', settlements)).toEqual(planNpcs('Kiesel', 'temperate', settlements))
  const names = (seed: string) => planNpcs(seed, 'temperate', settlements).map(npc => npc.name).join()
  expect(names('Kiesel')).not.toBe(names('Muschel'))
})

test('names on one island are unique, match the figure and look like German first names', () => {
  const settlements = [dock, ...Array.from({ length: 20 }, (_, index) => town(`Nebenort ${index}`, 4))]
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

test('every role works at least one chore and wears clothes that decode', () => {
  for (const [role, info] of Object.entries(npcRoles)) {
    expect(info.chores.length, role).toBeGreaterThan(0)
    const [npc] = planNpcs('Werkstatt', 'temperate', [{ name: role, budget: 1, sites: [site(role as NpcRole, 0, 0)] }])
    expect(decodeAppearance(npc.avatar), role).toBeDefined()
  }
})

test('prefab designs name residents with known roles, and families such as kilns and gardens are inhabited', () => {
  const { designs } = islandPrefabCatalog
  const inhabited = designs.filter(design => design.residents?.length)
  for (const design of inhabited) for (const role of design.residents!) expect(npcRoles[role], design.id).toBeDefined()
  const families = new Set(inhabited.map(design => design.family))
  for (const family of ['kiln', 'garden', 'well', 'woodland-hut', 'mine', 'observatory', 'town-housing']) expect(families).toContain(family)
  expect(designs.find(design => design.id === 'urban-markthalle')?.residents).toEqual(['grocer', 'builder'])
})

test('a generated town island seats NPCs at the dock and at its inhabited buildings with work spots to tend', () => {
  const terrain = new Terrain('urban:Quartier 0~normal', undefined, 512, 'square', 'urban')
  const settlements = npcSettlements(terrain)
  expect(settlements[0]).toMatchObject({ name: 'Bootssteg', budget: 3 })
  const capital = settlements.find(settlement => settlement.name === 'Hauptort')!
  expect(capital.budget).toBe(10)
  expect(capital.sites.map(site => site.role)).toEqual(expect.arrayContaining(['villager', 'grocer', 'innkeeper', 'baker']))
  const npcs = planNpcs('urban:Quartier 0~normal', terrain.biome, settlements)
  expect(npcs.slice(0, 3).map(npc => npc.role)).toEqual(['harbormaster', 'fisher', 'merchant'])
  expect(npcs.length).toBeGreaterThanOrEqual(capital.budget)
  expect(npcs.length).toBeLessThanOrEqual(MAX_NPCS)
  for (const npc of npcs) {
    expect(npc.workspots.length, npc.role).toBeGreaterThan(0)
    for (const spot of npc.workspots) expect(npcRoles[npc.role].chores).toContain(spot.chore)
  }
  const [x, , z] = terrain.dock.position
  expect(Math.hypot(npcs[0].anchor[0] - x, npcs[0].anchor[2] - z)).toBeLessThan(10)
})

test('a potter works at the oven of its kiln yard, facing the fire hole whichever way the yard turns', () => {
  const design = islandPrefabCatalog.designs.find(design => design.id === 'kiln-5')!
  for (const rotation of [0, 1, 2, 3]) {
    const kiln = new IslandPrefab(design, [0, 40, 0], 7, prefabPalette('temperate', design, 0), () => 39, undefined, rotation)
    const stoke = kiln.workspots.find(spot => spot.chore === 'stoke')!
    expect(stoke.at[1]).toBe(41)
    expect(kiln.writtenBlock([Math.floor(stoke.toward[0]), stoke.at[1], Math.floor(stoke.toward[2])])).toBe(Block.Furnace)
    expect(Math.hypot(stoke.toward[0] - stoke.at[0], stoke.toward[2] - stoke.at[2])).toBeCloseTo(3)
    const [potter] = npcSettlementsOf(kiln)
    expect(potter.role).toBe('potter')
    expect(potter.workspots.map(spot => spot.chore)).toEqual(expect.arrayContaining(['stoke', 'stock']))
  }
})
