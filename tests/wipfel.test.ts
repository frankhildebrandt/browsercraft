import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import crown from '../src/world/prefabs/island/definitions/forest/fallen-log/wipfel-im-unterholz'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the fallen crown keeps the path clear of leaves', () => {
  const spans = new Set<number>()
  const crowns = new Set<string | number | undefined>()
  const spreads = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 120; seed++) {
    const p = new IslandPrefab(crown, [12, 70, -20], seedHash(`Wipfel ${seed}`),
      prefabPalette('temperate', crown, seed), () => 62, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const end = Number(p.configuration.get('Hoflänge'))
    spans.add(end * 2 + 1)
    crowns.add(p.configuration.get('Krone'))
    spreads.add(p.configuration.get('Auslage'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = -end; z <= end; z++) {
      expect(at(0, 0, z) ?? Block.Air).not.toBe(Block.Air)
      if (z === 0 && p.configuration.get('Verschluss') === 'Eichentor') {
        const oak = at(0, 1, 0) ?? Block.Air
        expect(oak).toBeGreaterThanOrEqual(Block.OakGate)
        expect(oak).toBeLessThan(Block.OakGate + 4)
      } else expect(at(0, 1, z)).toBe(Block.Air)
    }
    if (p.configuration.get('Krone') === 'Dicht' && p.configuration.get('Auslage') !== 'Einseitig') {
      expect(at(2, 1, 0)).toBe(Block.Leaves)
    }
    if (p.configuration.get('Krone') === 'Herbst') expect(at(2, 1, 0)).toBe(Block.AutumnLeaves)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.AmberApricots }))
    expect(at(5, 1, 2)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([7, 9, 11]))
  expect(crowns.size).toBe(3)
  expect(spreads.size).toBe(3)
  expect(seals.size).toBe(2)
})
