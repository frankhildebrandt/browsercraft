import { expect, test } from 'vitest'
import { safeStand } from '../src/game/npcs/npc-ground'
import { npcRoles } from '../src/game/npcs/npc-roles'
import { bedPartner } from '../src/world/bed'
import { Block } from '../src/world/block-ids'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'
import type { PrefabDesign } from '../src/world/prefabs/island/prefab-design'
import { sampleSite } from './helpers/prefab-site'

function example(design: PrefabDesign, rotation: number) {
  return new IslandPrefab(design, [0, 40, 0], rotation + 12, prefabPalette('temperate', design, 0), () => 39, undefined, rotation)
}

test('every resident has a matching, safe place to work after all decorations are built', () => {
  const occupied = islandPrefabCatalog.designs.filter(d => d.residents?.length)
  expect(occupied.map(d => d.id)).toContain('regional-alpen-refuge')
  for (const design of occupied) for (const rotation of [0, 1, 2, 3]) {
    const { site: p, ground } = sampleSite(design, rotation)
    for (const role of design.residents!) {
      const spots = p.workspots.filter(spot => npcRoles[role].chores.includes(spot.chore))
      expect(spots.length, design.id + ' ' + role).toBeGreaterThan(0)
      for (const { at } of spots) {
        const read = (x: number, y: number, z: number) => p.writtenBlock([x, y, z]) ??
          (y <= ground(x, z) ? Block.Stone : y <= 30 ? Block.Water : Block.Air)
        expect(safeStand(read, at), design.id + ' ' + at).toBe(true)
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

test('all regional huts have an intact bed, a laid table and a clear aisle to the work area', () => {
  const huts = islandPrefabCatalog.designs.filter(d => d.family === 'regional' && d.id.endsWith('-refuge'))
  expect(huts).toHaveLength(19)
  for (const design of huts) for (let seed = 0; seed < 12; seed++) {
    const { site } = sampleSite(design, seed)
    const at = (x: number, y: number, z: number) => site.writtenBlock(site.world(x, y, z))
    const read = (x: number, y: number, z: number) => site.writtenBlock([x, y, z]) ?? Block.Air
    const bed = site.world(1 - site.width, 1, -1)
    const head = bedPartner(bed, read(...bed))
    expect(head, design.id).toBeDefined()
    expect(read(...head!.cell), design.id).toBe(head!.block)
    expect(at(2 - site.width, 1, site.length - 2), design.id).toBe(Block.DiningTable)
    expect([Block.PlaceSetting, Block.WindgrainLoaf], design.id).toContain(at(2 - site.width, 2, site.length - 2))
    for (let z = 2 - site.length; z <= site.length; z++) {
      expect(safeStand(read, site.world(0, 1, z)), design.id).toBe(true)
    }
  }
})
