import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { islandPrefabCatalog } from '../src/world/prefabs/island/catalog'
import type { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { sampleSite } from './helpers/prefab-site'

/** Compare occupied space above the floor, independent of materials, orientation and foundation depth. */
function shape(site: IslandPrefab) {
  const cells: string[] = []
  for (const [[x, y, z], block] of site.overview()) {
    if (y <= site.y || block === Block.Air || block === Block.Water) continue
    const [u, v] = [[x, z], [z, -x], [-x, -z], [-z, x]][site.rotation]
    cells.push([u, y - site.y, v].join())
  }
  return cells.sort().join('|')
}

const families = new Set(islandPrefabCatalog.designs.map(design => design.family))
const groups = [...families].map(f => islandPrefabCatalog.designs.filter(d => d.family === f))

for (const designs of groups.filter(group => group.length > 1)) {
  test(`${designs[0].family} variants have distinct silhouettes across the catalogue`, () => {
    const seen = new Map<string, string>()
    for (const design of designs) for (let i = 0; i < 12; i++) {
      const key = shape(sampleSite(design, i).site)
      if (!key) continue
      expect(seen.get(key) ?? design.id, design.id).toBe(design.id)
      seen.set(key, design.id)
    }
  })
}
