import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import trough from '../src/world/prefabs/island/definitions/field/well/wanderertrog'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the wayfarer trough keeps the path dry and varies the shelter', () => {
  const shelters = new Set<string | number | undefined>()
  const lengths = new Set<number>()
  const keeps = new Set<string | number | undefined>()
  const conditions = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 48; seed++) {
    const p = new IslandPrefab(trough, [12, 70, -20], seedHash(`Wanderertrog ${seed}`),
      prefabPalette('temperate', trough, seed), () => 62, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const yard = Number(p.configuration.get('Hoflänge'))
    const waterX = Number(p.configuration.get('TrogX'))
    const doorX = Number(p.configuration.get('TürX'))
    const doorZ = Number(p.configuration.get('TürZ'))
    shelters.add(p.configuration.get('Rastplatz'))
    lengths.add(Number(p.configuration.get('Troglänge')))
    keeps.add(p.configuration.get('Trogseite'))
    conditions.add(p.configuration.get('Erhaltung'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = 1; z <= yard; z++) {
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 0, z)).not.toBe(Block.Water)
    }
    expect(at(waterX, 0, 0)).toBe(Block.Water)
    expect(at(doorX, 0, doorZ)).not.toBe(Block.Water)
    if (p.configuration.get('Verschluss') === 'Eichentor') {
      const oak = at(doorX, 1, doorZ) ?? Block.Air
      expect(oak).toBeGreaterThanOrEqual(Block.OakGate)
      expect(oak).toBeLessThan(Block.OakGate + 4)
    } else expect(at(doorX, 1, doorZ)).toBe(Block.Air)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Rod }))
    expect(at(1, 1, 3)).toBe(Block.GlowMoss)
  }
  expect(shelters.size).toBe(3)
  expect(lengths).toEqual(new Set([3, 5, 7]))
  expect(keeps.size).toBe(2)
  expect(conditions.size).toBe(2)
  expect(seals.size).toBe(2)
})
