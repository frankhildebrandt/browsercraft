import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import bridge from '../src/world/prefabs/island/definitions/forest/bridge/totholzsteg'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the deadwood walk keeps the center log dry', () => {
  const spans = new Set<number>()
  const forms = new Set<string | number | undefined>()
  const states = new Set<string | number | undefined>()
  const beds = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 200; seed++) {
    const p = new IslandPrefab(bridge, [12, 70, -20], seedHash(`Totholzsteg ${seed}`),
      prefabPalette('temperate', bridge, seed), () => 62, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const end = Number(p.configuration.get('Hoflänge'))
    spans.add(end * 2 + 1)
    forms.add(p.configuration.get('Lage'))
    states.add(p.configuration.get('Zustand'))
    beds.add(p.configuration.get('Bachbett'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = -end; z <= end; z++) {
      expect(at(0, 0, z)).toBe(Block.Driftwood)
      expect(at(0, 0, z)).not.toBe(Block.Water)
      if (z === 0 && p.configuration.get('Verschluss') === 'Eichentor') {
        const oak = at(0, 1, 0) ?? Block.Air
        expect(oak).toBeGreaterThanOrEqual(Block.OakGate)
        expect(oak).toBeLessThan(Block.OakGate + 4)
      } else expect(at(0, 1, z)).toBe(Block.Air)
    }
    if (p.configuration.get('Lage') === 'Ein Stamm') expect(at(-1, 0, 0)).toBe(Block.Air)
    if (p.configuration.get('Lage') === 'Zwei Stämme') expect(at(-1, 0, 0)).toBe(Block.Driftwood)
    if (p.configuration.get('Zustand') === 'Bemoost') expect(at(-2, 1, 1)).toBe(Block.ShelfFungus)
    if (p.configuration.get('Bachbett') === 'Wasserlauf') expect(at(0, -1, 0)).toBe(Block.Water)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Block.RootTotem }))
    expect(at(3, 1, 2)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([7, 9, 11]))
  expect(forms.size).toBe(3)
  expect(states.size).toBe(3)
  expect(beds.size).toBe(3)
  expect(seals.size).toBe(2)
})
