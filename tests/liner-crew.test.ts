import { expect, test } from 'vitest'
import { CREW_ROLES, isCrew } from '../src/game/npcs/crew-roles'
import { crewScripts } from '../src/game/npcs/lore/liner-crew'
import { planNpcs } from '../src/game/npcs/npc-census'
import type { NpcSettlement } from '../src/game/npcs/npc-census'
import { isAnnouncement, NpcConversation } from '../src/game/npcs/npc-dialogue'
import type { DialogueContext } from '../src/game/npcs/npc-dialogue'
import { findStand } from '../src/game/npcs/npc-ground'
import { walkRadius } from '../src/game/npcs/npc-home'
import type { NpcRole } from '../src/game/npcs/npc-roles'
import { npcSettlements } from '../src/game/npcs/npc-sites'
import { planQuests } from '../src/game/quests/quest-board'
import { chunkOf } from '../src/world/grid'
import { LINER_ID, LINER_ISLAND } from '../src/world/liner-port'
import { Terrain } from '../src/world/terrain'
import { patterns } from '../src/world/weather-patterns'
import { SceneWorld } from '../tools/scenes/scene-world'

const PORT = 'steppe:Hafen 9~reich~liner'

const aboard: DialogueContext = {
  npc: 4, role: 'officer', name: 'Greta', title: 'Erste Offizierin', island: 'Hafen 9', climate: 'desert',
  weather: { ...patterns.hail, rainbow: 0 }, time: 300, hungry: true, player: 'Runa', freeBuild: false,
}

/** The lines one listener hears from one of the company, the introduction first. */
function heard(role: NpcRole, count: number, listener = 7) {
  const conversation = new NpcConversation(listener)
  return Array.from({ length: count }, () => conversation.next({ ...aboard, role }))
}

test('the whole company stands at free posts aboard and keeps close to them', () => {
  const terrain = new Terrain(PORT, undefined, LINER_ISLAND)
  const liner = terrain.prefabs.find(prefab => prefab.design.id === LINER_ID)!
  const { world } = new SceneWorld({ x: [chunkOf(liner.minX), chunkOf(liner.maxX)], z: [chunkOf(liner.minZ), chunkOf(liner.maxZ)] },
    { seed: PORT, width: LINER_ISLAND, shape: terrain.shape })
  const crew = planNpcs(PORT, terrain.biome, npcSettlements(terrain)).filter(npc => isCrew(npc.role))
  expect(crew.map(npc => npc.role).sort()).toEqual([...CREW_ROLES, 'steward'].sort())
  for (const npc of crew) {
    expect(findStand((x, y, z) => world.voxelAt(x, y, z), npc.anchor, 0, 0), npc.role).toEqual(npc.anchor)
    expect(walkRadius(npc), npc.role).toBe(2)
    expect(npc.workspots, npc.role).toHaveLength(1)
    expect(npc.anchor[0]).toBeGreaterThanOrEqual(liner.minX)
    expect(npc.anchor[0]).toBeLessThanOrEqual(liner.maxX + 1)
  }
})

test('an officer introduces itself and then explains the voyage step by step, round and round', () => {
  const { lines } = crewScripts.officer
  const talk = heard('officer', 2 * lines.length + 1)
  expect(talk[0]).toMatchObject({ topic: 'intro' })
  expect(talk[0].text).toContain('Greta, Erste Offizierin')
  expect(talk.slice(1).map(line => line.text)).toEqual([...lines, ...lines])
  expect(talk[1].text).toMatch(/Steuerrad.*drücke T/u)
  expect(talk.slice(1).every(line => line.topic === 'duty' && isAnnouncement(line.topic))).toBe(true)
})

test('the captain spins every yarn before one comes again and starts elsewhere for another listener', () => {
  const yarns = crewScripts.captain.lines
  expect(yarns.length).toBeGreaterThan(20)
  const told = heard('captain', yarns.length + 1).slice(1).map(line => line.text)
  expect(new Set(told).size).toBe(yarns.length)
  const openings = new Set(Array.from({ length: 12 }, (_, listener) => heard('captain', 2, listener)[1].text))
  expect(openings.size).toBeGreaterThan(3)
})

test.each(CREW_ROLES)('the %s keeps to its own subject and leaves no placeholder open', role => {
  const { lines } = crewScripts[role]
  for (const line of heard(role, lines.length + 1)) {
    expect(line.text).not.toMatch(/[{}]/u)
    expect(line.text.length).toBeLessThan(340)
    expect(['intro', 'duty']).toContain(line.topic)
  }
})

test('the company neither hands out errands nor receives any', () => {
  const roles: NpcRole[] = ['harbormaster', 'villager', 'warden', 'stargazer', ...CREW_ROLES]
  const port: NpcSettlement = { name: 'Hafen', budget: roles.length,
    sites: roles.map((role, index) => ({ role, at: [index * 9, 40, index * 5], workspots: [] })) }
  const residents = planNpcs(PORT, 'steppe', [port])
  const crew = new Set(residents.filter(npc => isCrew(npc.role)).map(npc => npc.id))
  expect(crew.size).toBe(CREW_ROLES.length)
  for (const seed of ['A', 'B', 'C', 'D', 'E', 'F']) {
    const quests = planQuests(seed, 'steppe', residents, [])
    expect(quests.length).toBeGreaterThan(0)
    for (const quest of quests) {
      expect(crew.has(quest.giver)).toBe(false)
      for (const objective of quest.objectives) if (objective.kind === 'errand') expect(crew.has(objective.npc)).toBe(false)
    }
  }
})
