import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import court from '../src/world/prefabs/island/definitions/forest/grove/kleiner-farnhof'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the fern court keeps the walk clear of fronds', () => {
  const spans = new Set<number>()
  const beds = new Set<string | number | undefined>()
  const rims = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 160; seed++) {
    const p = new IslandPrefab(court, [12, 70, -20], seedHash(`Farnhof ${seed}`),
      prefabPalette('temperate', court, seed), () => 62, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const end = Number(p.configuration.get('Hoflänge'))
    spans.add(end * 2 + 1)
    beds.add(p.configuration.get('Beet'))
    rims.add(p.configuration.get('Einfassung'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = -end; z <= end; z++) {
      expect(at(0, 0, z)).toBe(Block.MossCobble)
      if (z === 0 && p.configuration.get('Verschluss') === 'Eichentor') {
        const oak = at(0, 1, 0) ?? Block.Air
        expect(oak).toBeGreaterThanOrEqual(Block.OakGate)
        expect(oak).toBeLessThan(Block.OakGate + 4)
      } else expect(at(0, 1, z)).toBe(Block.Air)
    }
    const bed = p.configuration.get('Beet')
    if (bed === 'Dicht') expect(at(2, 1, 1)).toBe(Block.BogFern)
    if (bed === 'Lückig') {
      expect(at(2, 1, 2)).toBe(Block.BogFern)
      expect(at(2, 1, 1) ?? Block.Air).toBe(Block.Air)
    }
    if (bed === 'Rand') {
      expect(at(2, 1, -end + 1)).toBe(Block.BogFern)
      expect(at(2, 1, 0) ?? Block.Air).toBe(Block.Air)
    }
    const rim = p.configuration.get('Einfassung')
    if (rim === 'Granitrand') expect(at(3, 1, 1)).toBe(Block.Granite)
    if (rim === 'Moosschwelle') expect(at(3, 0, 1)).toBe(Block.MossCobble)
    if (rim === 'Offen') expect(at(3, 1, 1) ?? Block.Air).toBe(Block.Air)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Duskberries }))
    expect(at(5, 1, 2)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([7, 9, 11]))
  expect(beds.size).toBe(3)
  expect(rims.size).toBe(3)
  expect(seals.size).toBe(2)
})
