import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import roof from '../src/world/prefabs/island/definitions/forest/grove/gruenes-dach'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the green roof leaves headroom on the walk', () => {
  const spans = new Set<number>()
  const roofs = new Set<string | number | undefined>()
  const posts = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 200; seed++) {
    const p = new IslandPrefab(roof, [12, 70, -20], seedHash(`Dach ${seed}`),
      prefabPalette('temperate', roof, seed), () => 62, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const end = Number(p.configuration.get('Hoflänge'))
    spans.add(end * 2 + 1)
    roofs.add(p.configuration.get('Dach'))
    posts.add(p.configuration.get('Träger'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    const cover = p.configuration.get('Dach') === 'Moos' ? Block.MossCobble
      : p.configuration.get('Dach') === 'Herbst' ? Block.AutumnLeaves : Block.Leaves
    for (let z = -end; z <= end; z++) {
      expect(at(0, 0, z)).toBe(Block.MossCobble)
      expect(at(0, 2, z)).toBe(Block.Air)
      expect(at(0, 3, z)).toBe(cover)
      if (z === 0 && p.configuration.get('Verschluss') === 'Eichentor') {
        const oak = at(0, 1, 0) ?? Block.Air
        expect(oak).toBeGreaterThanOrEqual(Block.OakGate)
        expect(oak).toBeLessThan(Block.OakGate + 4)
      } else expect(at(0, 1, z)).toBe(Block.Air)
    }
    const bearer = p.configuration.get('Träger')
    if (bearer === 'Ecken') {
      expect(at(2, 2, end - 1)).toBe(Block.Log)
      expect(at(2, 2, 0) ?? Block.Air).toBe(Block.Air)
    }
    if (bearer === 'Eine Seite') {
      expect(at(2, 2, 2)).toBe(Block.Log)
      expect(at(-2, 2, 2) ?? Block.Air).toBe(Block.Air)
    }
    if (bearer === 'Kolonnade') {
      expect(at(2, 2, 2)).toBe(Block.Log)
      expect(at(-2, 2, 2)).toBe(Block.Log)
    }
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Glowfigs }))
    expect(at(5, 1, 2)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([7, 9, 11]))
  expect(roofs.size).toBe(3)
  expect(posts.size).toBe(3)
  expect(seals.size).toBe(2)
})
