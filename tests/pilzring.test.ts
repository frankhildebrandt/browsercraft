import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import ring from '../src/world/prefabs/island/definitions/forest/grove/pilzring'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the mushroom ring keeps a gap through the circle', () => {
  const radii = new Set<number>()
  const forms = new Set<string | number | undefined>()
  const fungi = new Set<string | number | undefined>()
  const soils = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 200; seed++) {
    const p = new IslandPrefab(ring, [12, 70, -20], seedHash(`Pilzring ${seed}`),
      prefabPalette('temperate', ring, seed), () => 62, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const radius = Number(p.configuration.get('Hoflänge'))
    radii.add(radius)
    forms.add(p.configuration.get('Ring'))
    fungi.add(p.configuration.get('Pilze'))
    soils.add(p.configuration.get('Boden'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    const floor = p.configuration.get('Boden') === 'Lehm' ? Block.SpringLoam : Block.MossCobble
    for (let z = -radius; z <= radius; z++) {
      expect(at(0, 0, z)).toBe(floor)
      if (z === 0 && p.configuration.get('Verschluss') === 'Eichentor') {
        const oak = at(0, 1, 0) ?? Block.Air
        expect(oak).toBeGreaterThanOrEqual(Block.OakGate)
        expect(oak).toBeLessThan(Block.OakGate + 4)
      } else expect(at(0, 1, z)).toBe(Block.Air)
    }
    const cap = p.configuration.get('Pilze') === 'Regale' ? Block.ShelfFungus : Block.VeilMushroom
    const form = p.configuration.get('Ring')
    if (form === 'Lücke') {
      expect(at(radius, 1, 0) ?? Block.Air).toBe(Block.Air)
      expect(at(-radius, 1, 0)).toBe(p.configuration.get('Pilze') === 'Gemischt' ? Block.ShelfFungus : cap)
    } else expect(at(radius, 1, 0)).toBe(cap)
    if (form === 'Doppelt') expect(at(radius - 1, 1, 0)).toBe(cap)
    if (form === 'Einfach') expect(at(radius - 1, 1, 0) ?? Block.Air).toBe(Block.Air)
    if (p.configuration.get('Boden') === 'Leuchtend') expect(at(-radius, 1, radius)).toBe(Block.GlowMoss)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Dewcaps }))
    expect(at(5, 1, 2)).toBe(Block.GlowMoss)
  }
  expect(radii).toEqual(new Set([2, 3, 4]))
  expect(forms.size).toBe(3)
  expect(fungi.size).toBe(3)
  expect(soils.size).toBe(3)
  expect(seals.size).toBe(2)
})
