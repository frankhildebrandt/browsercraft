import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { recipes } from '../src/game/crafting'
import { Block } from '../src/world/block-ids'
import { ladderSupported } from '../src/world/collision-shape'
import { npcRoles } from '../src/game/npcs/npc-roles'
import { safeStand } from '../src/game/npcs/npc-ground'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import { seedHash } from '../src/world/noise'
import netLoft from '../src/world/prefabs/island/definitions/shallows/stilt-house/netztrocknerei'
import driftwoodShed from '../src/world/prefabs/island/definitions/shallows/stilt-house/schwemmholzschuppen'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import { floodedReefOrnament } from '../src/world/reef-water'

function piers(design: typeof netLoft) {
  return Array.from({ length: 36 }, (_, i) => new IslandPrefab(design, [22, 31, -19], seedHash(`Pfahlwerk ${i}`),
    prefabPalette(i % 2 ? 'frostfjord' : 'mediterran', design, i), () => 25, undefined, i % 4))
}

function supportedLanding(p: IslandPrefab) {
  const ladders = [...p.overview()].filter(([, id]) => id >= Block.OakLadder && id < Block.OakLadder + 4)
  expect(ladders.length).toBeGreaterThan(1)
  const read = (x: number, y: number, z: number) => p.writtenBlock([x, y, z]) ?? Block.Air
  for (const [at, id] of ladders) expect(ladderSupported(id, at, read)).toBe(true)
}

test('the net loft varies its drying racks and leaves a supported way up from the water', () => {
  const sites = piers(netLoft)
  expect(new Set(sites.map(site => site.configuration.get('Trockengestelle')))).toEqual(new Set([2, 3]))
  expect(new Set(sites.map(site => site.configuration.get('Netzanordnung'))).size).toBe(2)
  expect(new Set(sites.map(site => site.configuration.get('Anleger'))).size).toBe(3)
  for (const site of sites) {
    const placed = [...site.overview()].filter(([, block]) => block === Block.DryingNet || block === Block.DryingNet + 1)
    expect(placed.length).toBeGreaterThanOrEqual(Number(site.configuration.get('Trockengestelle')) * 2)
    expect(site.chests[0]?.loot.some(({ id }) => id === Block.DryingNet)).toBe(true)
    supportedLanding(site)
  }
})

test('the driftwood landing has a repair bench, stored timber and an accessible ladder', () => {
  const sites = piers(driftwoodShed)
  expect(new Set(sites.map(site => site.configuration.get('Wandaufbau'))).size).toBe(2)
  expect(new Set(sites.map(site => site.configuration.get('Holzstapel')))).toEqual(new Set([2, 3]))
  for (const site of sites) {
    const cells = [...site.overview()]
    expect(cells.some(([, block]) => block === Block.Bench)).toBe(true)
    expect(cells.filter(([, block]) => block === Block.Driftwood).length).toBeGreaterThanOrEqual(Number(site.configuration.get('Holzstapel')))
    expect(site.chests[0]?.loot.some(({ id }) => id === Block.Driftwood)).toBe(true)
    supportedLanding(site)
  }
})

test('drying nets are open, two-sided panels that rotate on placement and drop the craftable net', () => {
  const net = blocks[Block.DryingNet]
  expect(net).toBeDefined()
  expect(net.occludes).toBe(false)
  expect(net.solid).toBe(false)
  expect(net.placementState(1)).toBe(net.id + 1)
  const rotated = blocks[net.id + 1]
  expect(rotated.drop).toBe(net.id)
  expect(rotated.parts).not.toEqual(net.parts)
  expect(recipes.some(recipe => recipe.result.id === net.id && recipe.station === 'bench')).toBe(true)
})

test('water surrounds the submerged rungs and leaves the upper landing dry', () => {
  const ladder = Block.OakLadder + 2
  const read = (x: number, y: number, z: number) => x === 0 && z === 0 ? ladder : y < 31 ? Block.Water : Block.Air
  expect(floodedReefOrnament(ladder, read, 0, 30, 0)).toBe(true)
  expect(floodedReefOrnament(ladder, read, 0, 31, 0)).toBe(false)
})

test('every navigation light and inhabited pier has a mooring, supported rungs and a safe duty station', () => {
  for (const design of islandPrefabCatalog.forSite('shallows').filter(d => d.residents?.length)) {
    for (const p of piers(design).slice(0, 12)) {
      const read = (x: number, y: number, z: number) => p.writtenBlock([x, y, z]) ?? (y < 31 ? Block.Water : Block.Air)
      expect(p.chests.length, design.name).toBeGreaterThan(0)
      for (const role of design.residents!) {
        const station = p.workspots.find(w => npcRoles[role].chores.includes(w.chore))
        expect(station && safeStand(read, station.at), design.name).toBe(true)
      }
      supportedLanding(p)
    }
  }
})
