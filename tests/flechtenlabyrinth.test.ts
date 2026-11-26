import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import maze from '../src/world/prefabs/island/definitions/forest/grove/flechtenlabyrinth'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the lichen maze keeps the aisle clear of hedges', () => {
  const spans = new Set<number>()
  const plans = new Set<string | number | undefined>()
  const lichens = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 200; seed++) {
    const p = new IslandPrefab(maze, [12, 70, -20], seedHash(`Flechten ${seed}`),
      prefabPalette('temperate', maze, seed), () => 62, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const end = Number(p.configuration.get('Hoflänge'))
    spans.add(end * 2 + 1)
    plans.add(p.configuration.get('Grundriss'))
    lichens.add(p.configuration.get('Flechte'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    const wall = p.configuration.get('Flechte') === 'Kahl' ? Block.Granite : Block.MossCobble
    for (let z = -end; z <= end; z++) {
      expect(at(0, 0, z)).toBe(Block.MossCobble)
      if (z === 0 && p.configuration.get('Verschluss') === 'Eichentor') {
        const oak = at(0, 1, 0) ?? Block.Air
        expect(oak).toBeGreaterThanOrEqual(Block.OakGate)
        expect(oak).toBeLessThan(Block.OakGate + 4)
      } else expect(at(0, 1, z)).toBe(Block.Air)
    }
    const plan = p.configuration.get('Grundriss')
    expect(at(2, 1, 1)).toBe(wall)
    if (plan === 'Gänge') expect(at(2, 1, 2) ?? Block.Air).toBe(Block.Air)
    if (plan === 'Kammern') expect(at(2, 1, 2)).toBe(wall)
    if (plan === 'Spiralarm') expect(at(-2, 1, 1) ?? Block.Air).toBe(Block.Air)
    if (p.configuration.get('Flechte') === 'Leuchtend') expect(at(2, 2, 1)).toBe(Block.GlowMoss)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.SnowLichen }))
    expect(at(5, 1, 2)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([7, 9, 11]))
  expect(plans.size).toBe(3)
  expect(lichens.size).toBe(3)
  expect(seals.size).toBe(2)
})
