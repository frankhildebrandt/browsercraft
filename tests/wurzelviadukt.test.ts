import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import bridge from '../src/world/prefabs/island/definitions/forest/bridge/wurzelviadukt'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the root viaduct keeps the aisle clear under the arch', () => {
  const spans = new Set<number>()
  const heights = new Set<string | number | undefined>()
  const forms = new Set<string | number | undefined>()
  const beds = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 160; seed++) {
    const p = new IslandPrefab(bridge, [12, 70, -20], seedHash(`Wurzelviadukt ${seed}`),
      prefabPalette('temperate', bridge, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const end = Number(p.configuration.get('Hoflänge'))
    const y = Number(p.configuration.get('LaufY'))
    const form = p.configuration.get('Bogen')
    spans.add(end * 2 + 1)
    heights.add(p.configuration.get('Höhe'))
    forms.add(form)
    beds.add(p.configuration.get('Bachbett'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = -end; z <= end; z++) {
      expect(at(0, y - 1, z)).toBe(Block.RootWicker)
      if (z === 0 && p.configuration.get('Verschluss') === 'Eichentor') {
        const oak = at(0, y, 0) ?? Block.Air
        expect(oak).toBeGreaterThanOrEqual(Block.OakGate)
        expect(oak).toBeLessThan(Block.OakGate + 4)
      } else expect(at(0, y, z)).toBe(Block.Air)
      expect(at(0, y + 1, z)).toBe(Block.Air)
    }
    if (form === 'Ein Bogen') expect(at(0, y + 2, 0)).toBe(Block.RootWicker)
    if (form === 'Doppelbogen') expect(at(0, y + 2, 2)).toBe(Block.RootWicker)
    if (form === 'Wurzelkorb') expect(at(2, y, 1)).toBe(Block.RootWicker)
    if (p.configuration.get('Bachbett') === 'Wasserlauf') expect(at(0, -1, 0)).toBe(Block.Water)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.MistBerries }))
    expect(at(4, 1, 2)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([7, 9, 11]))
  expect(heights.size).toBe(2)
  expect(forms.size).toBe(3)
  expect(beds.size).toBe(3)
  expect(seals.size).toBe(2)
})
