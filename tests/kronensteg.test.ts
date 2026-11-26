import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import walk from '../src/world/prefabs/island/definitions/forest/bridge/kronensteg'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the crown walk keeps a clear aisle through the leaves', () => {
  const spans = new Set<number>()
  const heights = new Set<string | number | undefined>()
  const crowns = new Set<string | number | undefined>()
  const widths = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 160; seed++) {
    const p = new IslandPrefab(walk, [12, 70, -20], seedHash(`Kronensteg ${seed}`),
      prefabPalette('temperate', walk, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const end = Number(p.configuration.get('Hoflänge'))
    const y = Number(p.configuration.get('LaufY'))
    const crown = p.configuration.get('Krone')
    spans.add(end * 2 + 1)
    heights.add(p.configuration.get('Höhe'))
    crowns.add(crown)
    widths.add(p.configuration.get('Stegbreite'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    expect(y).toBeGreaterThanOrEqual(4)
    for (let z = -end; z <= end; z++) {
      expect(at(0, y - 1, z)).not.toBe(Block.Air)
      if (z === 0 && p.configuration.get('Verschluss') === 'Eichentor') {
        const oak = at(0, y, 0) ?? Block.Air
        expect(oak).toBeGreaterThanOrEqual(Block.OakGate)
        expect(oak).toBeLessThan(Block.OakGate + 4)
      } else expect(at(0, y, z)).toBe(Block.Air)
      expect(at(0, y + 1, z)).toBe(Block.Air)
    }
    if (crown === 'Laubtunnel') expect(at(0, y + 2, 1)).toBe(Block.Leaves)
    if (crown === 'Herbstkrone') {
      expect(at(0, y + 2, 1)).toBe(Block.AutumnLeaves)
      expect(at(0, y + 2, 0)).not.toBe(Block.AutumnLeaves)
    }
    if (crown === 'Offene Krone') expect(at(0, y + 2, 0)).not.toBe(Block.Leaves)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.CloudHaws }))
    expect(at(3, 1, 2)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([7, 9, 11]))
  expect(heights.size).toBe(3)
  expect(crowns.size).toBe(3)
  expect(widths.size).toBe(2)
  expect(seals.size).toBe(2)
})
