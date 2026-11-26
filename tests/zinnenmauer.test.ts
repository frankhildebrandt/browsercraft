import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import wall from '../src/world/prefabs/island/definitions/field/wall/lange-zinnenmauer'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the long crenellated wall keeps the parapet clear', () => {
  const spans = new Set<number>()
  const fabrics = new Set<string | number | undefined>()
  const watches = new Set<string | number | undefined>()
  const states = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 160; seed++) {
    const p = new IslandPrefab(wall, [12, 70, -20], seedHash(`Zinnenmauer ${seed}`),
      prefabPalette('temperate', wall, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const end = Number(p.configuration.get('Hoflänge'))
    const y = Number(p.configuration.get('LaufY'))
    spans.add(end * 2 + 1)
    fabrics.add(p.configuration.get('Mauerwerk'))
    watches.add(p.configuration.get('Wacht'))
    states.add(p.configuration.get('Erhaltung'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    expect(y).toBeGreaterThanOrEqual(4)
    for (let z = -end; z <= end; z++) {
      expect(at(0, y - 1, z) ?? Block.Air).not.toBe(Block.Air)
      expect(at(0, y + 1, z)).toBe(Block.Air)
      if (z === 0 && p.configuration.get('Verschluss') === 'Eichentor') {
        const oak = at(0, y, 0) ?? Block.Air
        expect(oak).toBeGreaterThanOrEqual(Block.OakGate)
        expect(oak).toBeLessThan(Block.OakGate + 4)
      } else expect(at(0, y, z)).toBe(Block.Air)
    }
    if (p.configuration.get('Erhaltung') === 'Gepflegt') expect(at(2, y, 4) ?? Block.Air).not.toBe(Block.Air)
    if (p.configuration.get('Wacht') === 'Torhaus') {
      const gate = at(0, 1, 0) ?? Block.Air
      expect(gate).toBeGreaterThanOrEqual(Block.OakGate)
      expect(gate).toBeLessThan(Block.OakGate + 4)
    }
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.StormRivet }))
    expect(at(3, 1, 2)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([11, 17, 23]))
  expect(fabrics.size).toBe(3)
  expect(watches.size).toBe(3)
  expect(states.size).toBe(3)
  expect(seals.size).toBe(2)
})
