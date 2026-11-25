import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import trunk from '../src/world/prefabs/island/definitions/forest/fallen-log/gespaltener-riesenstamm'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the split trunk keeps a clear crack to walk', () => {
  const spans = new Set<number>()
  const splits = new Set<string | number | undefined>()
  const keeps = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 120; seed++) {
    const p = new IslandPrefab(trunk, [12, 70, -20], seedHash(`Riesenstamm ${seed}`),
      prefabPalette('temperate', trunk, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const end = Number(p.configuration.get('Hoflänge'))
    const y = Number(p.configuration.get('LaufY'))
    const split = p.configuration.get('Spalt')
    spans.add(end * 2 + 1)
    splits.add(split)
    keeps.add(p.configuration.get('Bruchseite'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = -end; z <= end; z++) {
      expect(at(0, y - 1, z) ?? Block.Air).not.toBe(Block.Air)
      expect(at(0, y + 1, z)).toBe(Block.Air)
      if (z === end && p.configuration.get('Verschluss') === 'Eichentor') {
        const oak = at(0, y, z) ?? Block.Air
        expect(oak).toBeGreaterThanOrEqual(Block.OakGate)
        expect(oak).toBeLessThan(Block.OakGate + 4)
      } else expect(at(0, y, z)).toBe(Block.Air)
    }
    if (split === 'Schmaler Riss') expect(at(1, y + 2, 0) ?? Block.Air).not.toBe(Block.Air)
    else expect(at(0, y + 2, 0)).toBe(Block.Air)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Glowfigs }))
    expect(at(3, y, 0)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([11, 13, 15]))
  expect(splits.size).toBe(3)
  expect(keeps.size).toBe(2)
  expect(seals.size).toBe(2)
})
