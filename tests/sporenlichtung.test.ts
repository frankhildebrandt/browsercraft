import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import clearing from '../src/world/prefabs/island/definitions/forest/grove/sporenlichtung'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the spore clearing keeps the walk clear of patches', () => {
  const spans = new Set<number>()
  const spores = new Set<string | number | undefined>()
  const spreads = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 200; seed++) {
    const p = new IslandPrefab(clearing, [12, 70, -20], seedHash(`Sporen ${seed}`),
      prefabPalette('temperate', clearing, seed), () => 62, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const end = Number(p.configuration.get('Hoflänge'))
    spans.add(end * 2 + 1)
    spores.add(p.configuration.get('Sporen'))
    spreads.add(p.configuration.get('Streuung'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    const patch = p.configuration.get('Sporen') === 'Leuchtend' ? Block.GlowMoss
      : p.configuration.get('Sporen') === 'Schleier' ? Block.VeilMushroom : Block.DewcapPatch
    for (let z = -end; z <= end; z++) {
      expect(at(0, 0, z)).toBe(Block.SporeLoam)
      if (z === 0 && p.configuration.get('Verschluss') === 'Eichentor') {
        const oak = at(0, 1, 0) ?? Block.Air
        expect(oak).toBeGreaterThanOrEqual(Block.OakGate)
        expect(oak).toBeLessThan(Block.OakGate + 4)
      } else expect(at(0, 1, z)).toBe(Block.Air)
    }
    const spread = p.configuration.get('Streuung')
    if (spread === 'Rand') {
      expect(at(2, 1, -end + 1)).toBe(patch)
      expect(at(2, 1, 0) ?? Block.Air).toBe(Block.Air)
    }
    if (spread === 'Inseln') {
      expect(at(2, 1, 2)).toBe(patch)
      expect(at(2, 1, 1) ?? Block.Air).toBe(Block.Air)
    }
    if (spread === 'Eine Seite') {
      expect(at(2, 1, 2)).toBe(patch)
      expect(at(-2, 1, 2) ?? Block.Air).toBe(Block.Air)
    }
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Dewcaps }))
    expect(at(5, 1, 2)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([7, 9, 11]))
  expect(spores.size).toBe(3)
  expect(spreads.size).toBe(3)
  expect(seals.size).toBe(2)
})
