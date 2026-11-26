import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import heap, { heapBlock, heapRise } from '../src/world/prefabs/island/definitions/mountain/mine/kupferhalde'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the copper heap leaves a lane between the spoil', () => {
  const heights = new Set<string | number | undefined>()
  const widths = new Set<string | number | undefined>()
  const veins = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(heap, [4, 70, 8], seedHash(`Kupferhalde ${seed}`),
      prefabPalette('klippen', heap, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const riseName = String(p.configuration.get('Höhe')) as 'Niedrig' | 'Mittel' | 'Hoch'
    const span = String(p.configuration.get('Breite')) as 'Schmal' | 'Breit'
    const vein = String(p.configuration.get('Erz')) as 'Wenig' | 'Band' | 'Reich'
    const rise = heapRise(riseName)
    heights.add(riseName)
    widths.add(span)
    veins.add(vein)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = -4; z <= 4; z++) {
      if (z === 4 && p.configuration.get('Verschluss') === 'Brettertor') continue
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    expect(at(0, 4, 0)).not.toBe(Block.MossCobble)
    expect(at(2, rise, 1)).toBe(heapBlock(vein, rise, 1))
    if (riseName !== 'Hoch') expect(at(2, 3, 1)).not.toBe(Block.MossCobble)
    if (span === 'Breit') expect(at(3, 1, 1)).toBe(heapBlock(vein, 1, 1))
    else expect(at(3, 1, 1)).not.toBe(Block.MossCobble)
    expect(at(1, 2, 1)).toBe(Block.GlowMoss)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.CopperIngot }))
  }
  expect(heights.size).toBe(3)
  expect(widths.size).toBe(2)
  expect(veins.size).toBe(3)
  expect(seals.size).toBe(2)
})
