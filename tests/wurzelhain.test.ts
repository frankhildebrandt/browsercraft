import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import grove from '../src/world/prefabs/island/definitions/forest/grove/wurzelhain'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the root grove keeps the aisle clear under the knees', () => {
  const spans = new Set<number>()
  const forms = new Set<string | number | undefined>()
  const soils = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 160; seed++) {
    const p = new IslandPrefab(grove, [12, 70, -20], seedHash(`Wurzelhain ${seed}`),
      prefabPalette('temperate', grove, seed), () => 62, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const end = Number(p.configuration.get('Hoflänge'))
    spans.add(end * 2 + 1)
    forms.add(p.configuration.get('Wuchs'))
    soils.add(p.configuration.get('Boden'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    const floor = p.configuration.get('Boden') === 'Lehm' ? Block.SpringLoam
      : p.configuration.get('Boden') === 'Moos' ? Block.MossCobble : Block.RootLoam
    for (let z = -end; z <= end; z++) {
      expect(at(0, 0, z)).toBe(floor)
      if (z === 0 && p.configuration.get('Verschluss') === 'Eichentor') {
        const oak = at(0, 1, 0) ?? Block.Air
        expect(oak).toBeGreaterThanOrEqual(Block.OakGate)
        expect(oak).toBeLessThan(Block.OakGate + 4)
      } else expect(at(0, 1, z)).toBe(Block.Air)
    }
    const form = p.configuration.get('Wuchs')
    if (form === 'Knie') {
      expect(at(2, 2, 2)).toBe(Block.RootWicker)
      expect(at(0, 3, 2) ?? Block.Air).toBe(Block.Air)
    }
    if (form === 'Bogen') {
      expect(at(0, 3, 2)).toBe(Block.RootWicker)
      expect(at(0, 1, 2)).toBe(Block.Air)
    }
    if (form === 'Korb') {
      expect(at(2, 1, 2)).toBe(Block.RootWicker)
      expect(at(3, 1, 2)).toBe(Block.RootWicker)
    }
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.ThornPear }))
    expect(at(5, 1, 2)).toBe(Block.GlowMoss)
    expect(at(4, 1, 0)).toBe(Block.RootTotem)
  }
  expect(spans).toEqual(new Set([7, 9, 11]))
  expect(forms.size).toBe(3)
  expect(soils.size).toBe(3)
  expect(seals.size).toBe(2)
})
