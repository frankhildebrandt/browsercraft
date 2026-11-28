import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { WATERLINE } from '../src/world/ocean'
import { PrefabCatalog } from '../src/world/prefabs/island/catalog'
import garden from '../src/world/prefabs/island/definitions/field/garden'
import { IslandPrefabs } from '../src/world/prefabs/island/placement'
import { definePrefab } from '../src/world/prefabs/island/prefab-design'

test('an extra garden uses its own dimensions and terrain probe reach when registered', () => {
  const profile = { width: 8, length: 3, height: 2, groundProbeReach: 12 }
  const design = definePrefab({ lore: { stories: ['Eine Geschichte vom Prüfstand.'] },
    id: 'garden-9', name: 'Test garden', family: 'garden', site: 'field', profile, trimOffset: 0,
  }, prefab => {
    const { width, length, height } = prefab
    prefab.box(-width, 0, -length, width, height, length, Block.GardenPaving)
  })
  const catalog = new PrefabCatalog([...garden, design])
  const ground = WATERLINE + 5
  const terrain = {
    width: 512, depth: 512, minX: -256, maxX: 255, minZ: -256, maxZ: 255,
    biome: 'temperate' as const, lakes: [],
    surface: () => ground, waterlineAt: () => WATERLINE,
    forbiddenPrefabGround: () => false, forestCoverage: () => 0,
  }
  const seed = 84
  const placed = new IslandPrefabs(terrain, seed, catalog).features
  const prefab = placed.find(feature => feature.design.id === design.id)
  if (!prefab) throw new Error('The registered garden was not placed')
  expect(prefab.y).toBe(ground + 1)
  expect([8, 9]).toContain(prefab.width)
  expect([3, 4]).toContain(prefab.length)
  expect([2, 3]).toContain(prefab.height)
  expect(prefab.topY).toBe(prefab.y + prefab.height)
  const cells = [...prefab.overview()]
  expect(cells).toHaveLength((2 * prefab.width + 1) * (2 * prefab.length + 1) * (prefab.height + 1))
  expect(cells.every(([, block]) => block === Block.GardenPaving)).toBe(true)

  const restricted = new IslandPrefabs({
    ...terrain,
    forbiddenPrefabGround: (x, z) => x === prefab.x + profile.groundProbeReach && z === prefab.z,
  }, seed, catalog)
  expect(restricted.features.some(feature => feature.x === prefab.x && feature.z === prefab.z)).toBe(false)
})
