import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import archway, { archSites } from '../src/world/prefabs/island/definitions/forest/woodland-ruin/eingewachsener-wegebogen'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the overgrown arches leave the path open', () => {
  const lengths = new Set<number>()
  const bows = new Set<string | number | undefined>()
  const growths = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 80; seed++) {
    const p = new IslandPrefab(archway, [4, 70, 8], seedHash(`Wegebogen ${seed}`),
      prefabPalette('temperate', archway, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const l = Number(p.configuration.get('Hoflänge'))
    const bow = String(p.configuration.get('Bögen')) as 'Eins' | 'Zwei' | 'Drei'
    lengths.add(l)
    bows.add(bow)
    growths.add(p.configuration.get('Bewuchs'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    expect(Number(p.configuration.get('Räume'))).toBe(archSites(l, bow).length)
    for (let z = -l; z <= l; z++) {
      if (z === l && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    for (const z of archSites(l, bow)) {
      expect(at(0, 3, z)).toBe(Block.MossCobble)
      expect(at(2, 1, z)).toBe(Block.MossCobble)
      expect(at(-2, 2, z)).toBe(Block.MossCobble)
    }
    if (p.configuration.get('Bewuchs') === 'Efeu') expect(at(3, 3, archSites(l, bow)[0])).toBe(Block.WallIvy + (p.rotation + 1) % 4)
    if (p.configuration.get('Bewuchs') === 'Wurzeln') expect(at(2, 4, archSites(l, bow)[0])).toBe(Block.RootWicker)
    if (p.configuration.get('Bewuchs') === 'Moos') expect(at(2, 4, archSites(l, bow)[0])).toBe(Block.GlowMoss)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Duskberries }))
    expect(at(4, 1, 0)).toBe(Block.GlowMoss)
  }
  expect(lengths).toEqual(new Set([2, 3, 4]))
  expect(bows.size).toBe(3)
  expect(growths.size).toBe(3)
  expect(seals.size).toBe(2)
})
