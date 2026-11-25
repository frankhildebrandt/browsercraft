import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import court from '../src/world/prefabs/island/definitions/field/court/bogenhof'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the arched court keeps a through-route and varies gates, bays and the stall', () => {
  const bays = new Set<number>()
  const gates = new Set<string | number | undefined>()
  const ages = new Set<string | number | undefined>()
  const conditions = new Set<string | number | undefined>()
  const stalls = new Set<string | number | undefined>()
  for (let seed = 0; seed < 36; seed++) {
    const p = new IslandPrefab(court, [12, 64, -20], seedHash(`Bogenhof ${seed}`),
      prefabPalette('temperate', court, seed), () => 60, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    bays.add(Number(p.configuration.get('Joche')))
    gates.add(p.configuration.get('Tore'))
    ages.add(p.configuration.get('Baualter'))
    conditions.add(p.configuration.get('Erhaltung'))
    stalls.add(p.configuration.get('Seitenlaube'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = -p.length; z <= p.length; z++) {
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    expect(at(0, 0, 0)).toBe(Block.CompassMosaic)
    if (p.configuration.get('Tore') === 'Vier') {
      for (let x = -p.width; x <= p.width; x++) expect(at(x, 1, 0)).toBe(Block.Air)
    }
    const side = p.configuration.get('Seitenlaube') === 'Links' ? -1 : 1
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.CopperIngot }))
    expect(p.chests[0].at[0]).toBe(p.world(side * (p.width - 2), 1, p.length - 4)[0])
    if (p.configuration.get('Erhaltung') === 'Eingestürzter Bogen') {
      expect([...p.overview()].some(([, block]) => block === Block.MossCobble)).toBe(true)
    }
  }
  expect(bays).toEqual(new Set([2, 3, 4]))
  expect(gates.size).toBe(2)
  expect(ages.size).toBe(2)
  expect(conditions.size).toBe(3)
  expect(stalls.size).toBe(2)
})
