import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import well from '../src/world/prefabs/island/definitions/field/well/brunnen-mit-giebel'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the gabled well keeps the path off the shaft and varies the cover and the gate', () => {
  const depths = new Set<number>()
  const spans = new Set<string | number | undefined>()
  const keeps = new Set<string | number | undefined>()
  const conditions = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 36; seed++) {
    const p = new IslandPrefab(well, [12, 70, -20], seedHash(`Giebelbrunnen ${seed}`),
      prefabPalette('temperate', well, seed), () => 62, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const length = Number(p.configuration.get('Hoflänge'))
    const side = p.configuration.get('Schöpfseite') === 'Links' ? -1 : 1
    const depth = Number(p.configuration.get('Schachttiefe'))
    const doorX = Number(p.configuration.get('TürX'))
    const doorZ = Number(p.configuration.get('TürZ'))
    const chestX = Number(p.configuration.get('KistenX'))
    const chestZ = Number(p.configuration.get('KistenZ'))
    const sealed = p.configuration.get('Verschluss') === 'Eichentor'
    depths.add(depth)
    spans.add(p.configuration.get('Giebel'))
    keeps.add(p.configuration.get('Schöpfseite'))
    conditions.add(p.configuration.get('Erhaltung'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = 1; z <= length; z++) {
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    expect(at(side * 2, -depth, 0)).toBe(Block.Water)
    expect(at(side * 2, 1, 0)).toBe(Block.Air)
    if (sealed) {
      const oak = at(doorX, 1, doorZ)
      expect(oak).toBeGreaterThanOrEqual(Block.OakGate)
      expect(oak).toBeLessThan(Block.OakGate + 4)
    } else expect(at(doorX, 1, doorZ)).toBe(Block.Air)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Block.RopeCoil }))
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Rod }))
    expect(at(chestX, 1, chestZ)).toBe(Block.Chest)
    expect(at(1, 1, 2)).toBe(Block.GlowMoss)
  }
  expect(depths).toEqual(new Set([4, 6]))
  expect(spans.size).toBe(2)
  expect(keeps.size).toBe(2)
  expect(conditions.size).toBe(3)
  expect(seals.size).toBe(2)
})
