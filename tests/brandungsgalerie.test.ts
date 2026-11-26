import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import gallery, { galleryStone, galleryXs } from '../src/world/prefabs/island/definitions/shore/shore-arch/kleine-brandungsgalerie'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the surf gallery keeps a covered walk and a brinefruit cache', () => {
  const bays = new Set<number>()
  const stones = new Set<string>()
  const sprays = new Set<string>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 72; seed++) {
    const p = new IslandPrefab(gallery, [4, 70, 8], seedHash(`Brandung ${seed}`),
      prefabPalette('suedsee', gallery, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const count = Number(p.configuration.get('Joche')) as 2 | 3
    const rock = String(p.configuration.get('Stein')) as 'Kalk' | 'Holz' | 'Basalt'
    const spray = String(p.configuration.get('Gischt'))
    const stone = galleryStone(rock)
    const sealed = p.configuration.get('Verschluss') === 'Eichentor'
    bays.add(count)
    stones.add(rock)
    sprays.add(spray)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (const x of galleryXs(count)) {
      if (x !== -count || !sealed) {
        expect(at(x, 1, 1)).toBe(Block.Air)
        expect(at(x, 2, 1)).toBe(Block.Air)
      }
      expect(at(x, 2, 2)).toBe(stone)
    }
    expect(at(0, 4, 1)).toBe(Block.SlateRoof)
    expect(at(0, 2, 0)).toBe(stone)
    if (spray === 'Nass') expect(at(0, 0, 3)).toBe(Block.Water)
    if (spray === 'Moosig') expect(at(count, 5, 2)).toBe(Block.GlowMoss)
    else expect(at(-count, 3, 0)).toBe(Block.GlowMoss)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Brinefruit }))
  }
  expect(bays.size).toBe(2)
  expect(stones.size).toBe(3)
  expect(sprays.size).toBe(3)
  expect(seals.size).toBe(2)
})
