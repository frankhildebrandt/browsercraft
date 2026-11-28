import { expect, test } from 'vitest'
import { safeStand } from '../src/game/npcs/npc-ground'
import { npcRoles } from '../src/game/npcs/npc-roles'
import { bedPartner } from '../src/world/bed'
import { Block } from '../src/world/block-ids'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import type { PrefabDesign } from '../src/world/prefabs/island/prefab-design'

function example(design: PrefabDesign, rotation: number) {
  return new IslandPrefab(design, [0, 40, 0], rotation + 12, prefabPalette('temperate', design, 0), () => 39, undefined, rotation)
}

test('regional households, mountain refuges, farms and town squares have a clear standing place for their role', () => {
  const occupied = islandPrefabCatalog.designs.filter(d => ['regional', 'refuge', 'farm-landmark', 'town-space'].includes(d.family) && d.residents?.length)
  expect(occupied.map(d => d.id)).toContain('regional-alpen-refuge')
  for (const design of occupied) for (const rotation of [0, 1, 2, 3]) {
    const p = example(design, rotation)
    for (const role of design.residents!) {
      const spots = p.workspots.filter(spot => npcRoles[role].chores.includes(spot.chore))
      expect(spots.length, design.id).toBeGreaterThan(0)
      for (const { at } of spots) {
        expect(safeStand((x, y, z) => p.writtenBlock([x, y, z]) ?? (y <= 39 ? Block.Stone : Block.Air), at), design.id).toBe(true)
      }
    }
  }
})

test('bed pairs survive furnishing and stairs on every residential floor', () => {
  for (const id of ['urban-gasthaus', 'urban-erkerhaus', 'urban-kanalhaus', 'urban-mietshaus', 'urban-giebelbaeckerei',
    'regional-alpen-refuge']) for (const rotation of [0, 1, 2, 3]) {
    const p = example(islandPrefabCatalog.designs.find(d => d.id === id)!, rotation)
    const beds = [...p.overview()].filter(([, block]) => block >= Block.Bed && block < Block.Bed + 4)
    const floors = Number(p.configuration.get('Geschosse') ?? 1)
    const publicFloor = Number(p.configuration.get('Innenausbau') === 'Gasthaus')
    expect(beds, id).toHaveLength(floors - publicFloor)
    for (const [cell, block] of beds) {
      const head = bedPartner(cell, block)!
      expect(p.writtenBlock(head.cell), id).toBe(head.block)
    }
  }
})
