import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import gallery, { galleryGlass, galleryStone, galleryZs } from '../src/world/prefabs/island/definitions/underwater/reef-arcade/blaue-bogengalerie'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the glass gallery keeps a walk under the arches and a glass cache', () => {
  const counts = new Set<number>()
  const stones = new Set<string>()
  const colors = new Set<string>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(gallery, [4, 70, 8], seedHash(`Galerie ${seed}`),
      prefabPalette('suedsee', gallery, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const count = Number(p.configuration.get('Bögen')) as 2 | 3 | 4
    const rock = String(p.configuration.get('Rahmen')) as 'Kalk' | 'Basalt' | 'Marmor'
    const color = String(p.configuration.get('Glas')) as 'Violett' | 'Grün' | 'Bernstein'
    const stone = galleryStone(rock)
    const glass = galleryGlass(color)
    const zs = galleryZs(count)
    const sealed = p.configuration.get('Verschluss') === 'Eichentor'
    counts.add(count)
    stones.add(rock)
    colors.add(color)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (const z of [-3, -2, -1, 0, 1, 2, 3, 4]) {
      expect(at(0, 1, z)).toBe(Block.Water)
      expect(at(0, 2, z)).toBe(Block.Water)
    }
    if (!sealed) expect(at(0, 1, -4)).toBe(Block.Water)
    expect(at(2, 1, zs[0])).toBe(stone)
    expect(at(2, 2, zs[0])).toBe(glass)
    expect(at(2, 3, zs[0])).toBe(stone)
    expect(at(0, 4, zs[0])).toBe(Block.SlateRoof)
    if (count === 2) expect(at(2, 2, 0)).toBeUndefined()
    expect(at(-2, 5, zs[0])).toBe(Block.GlowMoss)
    expect(at(3, 1, 0)).toBe(Block.Water)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Glass }))
  }
  expect(counts.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(colors.size).toBe(3)
  expect(seals.size).toBe(2)
})
