import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import temple, { templeHalf, templeStone } from '../src/world/prefabs/island/definitions/reef/submerged-ruin/alter-quelltempel'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the spring temple keeps an aisle to the cella and an emerald cache', () => {
  const lengths = new Set<string>()
  const stones = new Set<string>()
  const springs = new Set<string>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(temple, [4, 70, 8], seedHash(`Quelltempel ${seed}`),
      prefabPalette('suedsee', temple, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const length = String(p.configuration.get('Halle')) as 'Kurz' | 'Mittel' | 'Lang'
    const rock = String(p.configuration.get('Stein')) as 'Kalk' | 'Travertin' | 'Marmor'
    const spring = String(p.configuration.get('Quelle'))
    const stone = templeStone(rock)
    const half = templeHalf(length)
    const sealed = p.configuration.get('Verschluss') === 'Eichentor'
    lengths.add(length)
    stones.add(rock)
    springs.add(spring)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (const z of [0, 1, 2, half]) {
      expect(at(0, 1, z)).toBe(Block.Water)
      expect(at(0, 2, z)).toBe(Block.Water)
    }
    if (!sealed) expect(at(0, 1, -1)).toBe(Block.Water)
    expect(at(-2, 2, 0)).toBe(stone)
    expect(at(2, 4, 0)).toBe(Block.SlateRoof)
    expect(at(0, 4, 0)).toBe(Block.Water)
    if (spring === 'Nass') expect(at(-1, 0, -1)).toBe(Block.Water)
    else expect(at(-1, 0, -1)).toBe(Block.Sand)
    if (spring === 'Moosig') expect(at(-1, 1, -1)).toBe(Block.GlowMoss)
    else expect(at(-2, 5, 0)).toBe(Block.GlowMoss)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Emerald }))
  }
  expect(lengths.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(springs.size).toBe(3)
  expect(seals.size).toBe(2)
})
