import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import hut from '../src/world/prefabs/island/definitions/forest/woodland-hut/huette-am-wildwechsel'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the game trail stays clear beside the hut', () => {
  const spans = new Set<number>()
  const sides = new Set<string | number | undefined>()
  const roofs = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 80; seed++) {
    const p = new IslandPrefab(hut, [6, 70, -4], seedHash(`Wildwechsel ${seed}`),
      prefabPalette('temperate', hut, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const end = Number(p.configuration.get('Hoflänge'))
    const side = Number(p.configuration.get('HütteX'))
    spans.add(end)
    sides.add(p.configuration.get('Hütte'))
    roofs.add(p.configuration.get('Dach'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = -end; z <= end; z++) {
      expect(at(0, 0, z)).toBe(Block.RootLoam)
      if (z === end && p.configuration.get('Verschluss') === 'Eichentor') {
        const oak = at(0, 1, end) ?? Block.Air
        expect(oak).toBeGreaterThanOrEqual(Block.OakGate)
        expect(oak).toBeLessThan(Block.OakGate + 4)
      } else expect(at(0, 1, z)).toBe(Block.Air)
    }
    expect(at(side * 2, 1, 0)).toBe(Block.Air)
    expect(at(side * 3, 1, 0)).toBe(Block.Air)
    expect(at(2, 1, -end + 1)).toBe(Block.Log)
    if (p.configuration.get('Dach') === 'Laub') expect(at(side * 3, 3, 0)).toBe(Block.Leaves)
    if (p.configuration.get('Dach') === 'Bretter') expect(at(side * 3, 3, 0)).toBe(Block.Boards)
    if (p.configuration.get('Dach') === 'Offen') expect(at(side * 3, 3, 0) ?? Block.Air).toBe(Block.Air)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.MistBerries }))
    expect(at(side * 5, 1, 2)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([2, 3, 4]))
  expect(sides.size).toBe(2)
  expect(roofs.size).toBe(3)
  expect(seals.size).toBe(2)
})
