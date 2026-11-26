import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import house from '../src/world/prefabs/island/definitions/field/well/steinernes-wasserhaus'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the stone water house keeps the path dry and varies the basin and the roof', () => {
  const spans = new Set<string | number | undefined>()
  const keeps = new Set<string | number | undefined>()
  const roofs = new Set<string | number | undefined>()
  const conditions = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 48; seed++) {
    const p = new IslandPrefab(house, [12, 70, -20], seedHash(`Wasserhaus ${seed}`),
      prefabPalette('temperate', house, seed), () => 62, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const length = Number(p.configuration.get('Hoflänge'))
    const basin = Number(p.configuration.get('BeckenX'))
    const doorX = Number(p.configuration.get('TürX'))
    const doorZ = Number(p.configuration.get('TürZ'))
    spans.add(p.configuration.get('Haus'))
    keeps.add(p.configuration.get('Becken'))
    roofs.add(p.configuration.get('Dach'))
    conditions.add(p.configuration.get('Erhaltung'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = 1; z <= length; z++) {
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 0, z)).not.toBe(Block.Water)
    }
    expect(at(basin, 0, 0)).toBe(Block.Water)
    expect(at(doorX, 0, doorZ)).not.toBe(Block.Water)
    if (p.configuration.get('Verschluss') === 'Eichentor') {
      const oak = at(doorX, 1, doorZ) ?? Block.Air
      expect(oak).toBeGreaterThanOrEqual(Block.OakGate)
      expect(oak).toBeLessThan(Block.OakGate + 4)
    } else expect(at(doorX, 1, doorZ)).toBe(Block.Air)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Rod }))
    expect(at(1, 1, 2)).toBe(Block.GlowMoss)
  }
  expect(spans.size).toBe(2)
  expect(keeps.size).toBe(2)
  expect(roofs.size).toBe(2)
  expect(conditions.size).toBe(3)
  expect(seals.size).toBe(2)
})
