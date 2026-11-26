import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import group from '../src/world/prefabs/island/definitions/forest/fallen-log/sturmholzgruppe'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the blowdown keeps a clear path through the trunks', () => {
  const spans = new Set<number>()
  const layouts = new Set<string | number | undefined>()
  const states = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 120; seed++) {
    const p = new IslandPrefab(group, [12, 70, -20], seedHash(`Sturmholz ${seed}`),
      prefabPalette('temperate', group, seed), () => 62, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const end = Number(p.configuration.get('Hoflänge'))
    spans.add(end * 2 + 1)
    layouts.add(p.configuration.get('Lage'))
    states.add(p.configuration.get('Zustand'))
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
    if (p.configuration.get('Lage') === 'Kreuz') {
      expect(at(2, 1, 2) ?? Block.Air).not.toBe(Block.Air)
      expect(at(0, 1, 2)).toBe(Block.Air)
    }
    if (p.configuration.get('Lage') === 'Parallel') expect(at(3, 0, 1) ?? Block.Air).not.toBe(Block.Air)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Windgrain }))
    expect(at(5, 1, 2)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([7, 9, 11]))
  expect(layouts.size).toBe(3)
  expect(states.size).toBe(3)
  expect(seals.size).toBe(2)
})
