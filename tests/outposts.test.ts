import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import { outpostSpecs, outposts } from '../src/world/prefabs/island/definitions/field/outpost/catalog'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('fifty outposts keep a clear walk and a themed cache', () => {
  expect(outposts).toHaveLength(50)
  expect(new Set(outposts.map(design => design.id)).size).toBe(50)
  const kinds = new Set<string>()
  const spans = new Set<number>()
  for (const [index, design] of outposts.entries()) {
    const spec = outpostSpecs[index]
    const seals = new Set<string | number | undefined>()
    for (let seed = 0; seed < 8; seed++) {
      const p = new IslandPrefab(design, [8, 70, 4], seedHash(`${spec.name} ${seed}`),
        prefabPalette('temperate', design, seed), () => 70, undefined, seed % 4)
      const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
      const end = Number(p.configuration.get('Hoflänge'))
      spans.add(end)
      kinds.add(String(p.configuration.get('Art')))
      seals.add(p.configuration.get('Verschluss'))
      expect(p.accessPoints.length).toBeGreaterThan(0)
      for (let z = -end; z <= end; z++) {
        expect(at(0, 0, z)).toBe(spec.floor)
        if (z === 0 && p.configuration.get('Verschluss') === 'Eichentor') {
          const oak = at(0, 1, 0) ?? Block.Air
          expect(oak).toBeGreaterThanOrEqual(Block.OakGate)
          expect(oak).toBeLessThan(Block.OakGate + 4)
        } else expect(at(0, 1, z)).toBe(Block.Air)
      }
      expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: spec.loot }))
      expect(at(4, 1, 1)).toBe(Block.GlowMoss)
    }
    expect(seals.size).toBe(2)
  }
  expect(kinds.size).toBe(8)
  expect(spans).toEqual(new Set([3, 5, 7]))
})
