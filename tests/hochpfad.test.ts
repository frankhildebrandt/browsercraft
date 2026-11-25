import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import path from '../src/world/prefabs/island/definitions/forest/bridge/hochpfad'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the high path keeps the walk above the undergrowth', () => {
  const spans = new Set<number>()
  const heights = new Set<string | number | undefined>()
  const widths = new Set<string | number | undefined>()
  const floors = new Set<string | number | undefined>()
  const rails = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 200; seed++) {
    const p = new IslandPrefab(path, [12, 70, -20], seedHash(`Hochpfad ${seed}`),
      prefabPalette('temperate', path, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const end = Number(p.configuration.get('Hoflänge'))
    const walk = Number(p.configuration.get('LaufY'))
    spans.add(end * 2 + 1)
    heights.add(p.configuration.get('Höhe'))
    widths.add(p.configuration.get('Stegbreite'))
    floors.add(p.configuration.get('Unterholz'))
    rails.add(p.configuration.get('Geländer'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    expect(walk).toBeGreaterThan(1)
    for (let z = -end; z <= end; z++) {
      expect(at(0, walk - 1, z)).not.toBe(Block.Air)
      expect(at(0, walk - 1, z)).not.toBe(Block.Water)
      if (z === 0 && p.configuration.get('Verschluss') === 'Eichentor') {
        const oak = at(0, walk, 0) ?? Block.Air
        expect(oak).toBeGreaterThanOrEqual(Block.OakGate)
        expect(oak).toBeLessThan(Block.OakGate + 4)
      } else expect(at(0, walk, z)).toBe(Block.Air)
    }
    if (p.configuration.get('Unterholz') === 'Farne') expect(at(0, 0, 0)).toBe(Block.BogFern)
    if (p.configuration.get('Unterholz') === 'Wurzeln') expect(at(0, 0, 0)).toBe(Block.RootWicker)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Block.ShelfFungus }))
    expect(at(3, 1, 2)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([7, 9, 11]))
  expect(heights.size).toBe(3)
  expect(widths.size).toBe(2)
  expect(floors.size).toBe(3)
  expect(rails.size).toBe(3)
  expect(seals.size).toBe(2)
})
