import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import log from '../src/world/prefabs/island/definitions/forest/fallen-log/kaeferholz'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the beetle wood keeps the gallery walk clear', () => {
  const spans = new Set<number>()
  const galleries = new Set<string | number | undefined>()
  const keeps = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 120; seed++) {
    const p = new IslandPrefab(log, [12, 70, -20], seedHash(`Käferholz ${seed}`),
      prefabPalette('temperate', log, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const end = Number(p.configuration.get('Hoflänge'))
    const y = Number(p.configuration.get('LaufY'))
    const gallery = p.configuration.get('Fraßbild')
    spans.add(end * 2 + 1)
    galleries.add(gallery)
    keeps.add(p.configuration.get('Fraßseite'))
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
    if (gallery === 'Viele Löcher') expect(at(2, y, 1)).toBe(Block.Air)
    if (gallery === 'Wenige Löcher') expect(at(0, y + 2, 0) ?? Block.Air).not.toBe(Block.Air)
    if (gallery === 'Seitenkammer') expect(Math.abs(Number(p.configuration.get('KammerX')))).toBe(2)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Dewcaps }))
    expect(at(4, y, 1)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([11, 13, 15]))
  expect(galleries.size).toBe(3)
  expect(keeps.size).toBe(2)
  expect(seals.size).toBe(2)
})
