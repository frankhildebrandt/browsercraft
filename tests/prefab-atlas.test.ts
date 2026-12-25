import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { isSolid } from '../src/blocks/catalog'
import { safeStand } from '../src/game/npcs/npc-ground'
import { bodyClear } from '../src/game/player'
import { biomeName } from '../src/world/biomes'
import { Block } from '../src/world/block-ids'
import { ladderSupported } from '../src/world/collision-shape'
import { validIslandWidth } from '../src/world/island-size'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import { Terrain } from '../src/world/terrain'
import { followPrefabRoute, hasPrefabRoute } from './helpers/prefab-routes'
import { terrainReader } from './metro-walk'
import { checkTreasure } from './helpers/prefab-treasure'

const atlas = readFileSync(new URL('../docs/prefab-katalog.md', import.meta.url), 'utf8')
const rows = atlas.split('\n').filter(line => line.startsWith('| `')).map(line => {
  const [, id, name, biome, seed, size, shape, at] = line.split('|').map(cell => cell.trim().replaceAll('`', ''))
  return { id, name, biome, seed, size, shape, at }
})

test('the field guide lists every island design once under its current name', () => {
  const designs = islandPrefabCatalog.designs.map(d => [d.id, d.name])
  expect(rows.map(d => [d.id, d.name]).sort()).toEqual(designs.sort())
})

/** Regenerate the documented worlds on demand, sharing terrain and chunks between neighbours. */
const select = process.env.PREFAB_ATLAS
if (select) {
  const visits = rows.filter(row => select === 'all' || row.id === select)
  if (!visits.length) throw new Error(`Unbekannter Fundort ${select}`)
  const islands = new Map<string, typeof rows>()
  for (const visit of visits) {
    const key = [visit.seed, visit.size, visit.shape].join(' · ')
    const group = islands.get(key) ?? []
    group.push(visit)
    islands.set(key, group)
  }

  for (const [label, group] of islands) test(label, () => {
    const { seed, size, shape } = group[0]
    const width = Number(size)
    if (!validIslandWidth(width)) throw new Error(`Ungültige Breite ${size}`)
    if (shape !== 'Oval' && shape !== 'Organisch') throw new Error(`Unbekannte Küstenform ${shape}`)
    const terrain = new Terrain(seed, undefined, width, shape === 'Oval' ? 'oval' : 'wild')
    const read = terrainReader(terrain)
    const tunnels = terrain.secretPassages.map(({ works }) => works)
    for (const { id, biome, at } of group) {
      const site = terrain.surfacePrefabs.find(p => p.design.id === id)
      if (!site) throw new Error(`${id} fehlt auf ${seed}`)
      expect(biomeName(terrain.biome), id).toBe(biome)
      expect([site.x, site.y, site.z].join(' / '), id).toBe(at)
      checkTreasure(site, read)
      if (hasPrefabRoute(site.design)) followPrefabRoute(site, read)
      for (const { at } of site.chests) expect(read(...at), id).toBe(Block.Chest)
      for (const { at } of site.workspots) expect(safeStand(read, at), id).toBe(true)
      for (const { at: [x, y, z] } of site.accessPoints) {
        expect(bodyClear([x + .5, y + 1, z + .5], read), id).toBe(true)
      }
      for (const [cell, block] of site.overview()) {
        if (isSolid(block) && read(...cell) !== block && !tunnels.some(({ prefab }) => prefab.writtenBlock(cell) !== undefined)) throw new Error(`${id} überbaut bei ${cell}`)
        if (!ladderSupported(block, cell, read)) throw new Error(`${id} ohne Halt bei ${cell}`)
      }
    }
  }, 30_000)
}
