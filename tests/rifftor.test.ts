import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import gate, { reefCrown, reefHalf, reefStone } from '../src/world/prefabs/island/definitions/underwater/reef-arcade/durchschwimmbares-rifftor'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the reef gate keeps an air passage and a gold cache', () => {
  const widths = new Set<string>()
  const stones = new Set<string>()
  const crowns = new Set<string>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(gate, [4, 70, 8], seedHash(`Rifftor ${seed}`),
      prefabPalette('suedsee', gate, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const width = String(p.configuration.get('Breite')) as 'Eng' | 'Weit'
    const rock = String(p.configuration.get('Stein')) as 'Kalk' | 'Travertin' | 'Basalt'
    const crown = String(p.configuration.get('Krone')) as 'Fächer' | 'Röhre' | 'Perle'
    const stone = reefStone(rock)
    const half = reefHalf(width)
    const sealed = p.configuration.get('Verschluss') === 'Eichentor'
    widths.add(width)
    stones.add(rock)
    crowns.add(crown)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (const z of [-1, 0, 1, 2, 3]) {
      expect(at(0, 1, z)).toBe(Block.Water)
      expect(at(0, 2, z)).toBe(Block.Water)
    }
    if (!sealed) expect(at(0, 1, -2)).toBe(Block.Water)
    expect(at(0, 4, 0)).toBe(stone)
    expect(at(half, 2, 0)).toBe(stone)
    expect(at(1, 2, 0)).toBe(width === 'Weit' ? Block.Water : stone)
    expect(at(0, 5, 0)).toBe(reefCrown(crown))
    expect(at(-half, 5, 0)).toBe(Block.GlowMoss)
    expect(at(half + 1, 1, 0)).toBe(Block.Water)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.GoldIngot }))
  }
  expect(widths.size).toBe(2)
  expect(stones.size).toBe(3)
  expect(crowns.size).toBe(3)
  expect(seals.size).toBe(2)
})
