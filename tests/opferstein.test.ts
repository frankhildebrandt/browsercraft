import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import altar, { altarGift, altarHalf, altarSpan, altarStone } from '../src/world/prefabs/island/definitions/reef/submerged-ruin/ueberfluteter-opferstein'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the drowned altar keeps a path beside the slab and an opal cache', () => {
  const sizes = new Set<string>()
  const stones = new Set<string>()
  const gifts = new Set<string>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(altar, [4, 70, 8], seedHash(`Opferstein ${seed}`),
      prefabPalette('suedsee', altar, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const size = String(p.configuration.get('Platte')) as 'Klein' | 'Mittel' | 'Gross'
    const rock = String(p.configuration.get('Stein')) as 'Kalk' | 'Travertin' | 'Basalt'
    const gift = String(p.configuration.get('Opfer')) as 'Muschel' | 'Tang' | 'Laterne'
    const stone = altarStone(rock)
    const half = altarHalf(size)
    const slab = altarSpan(size)
    const sealed = p.configuration.get('Verschluss') === 'Eichentor'
    sizes.add(size)
    stones.add(rock)
    gifts.add(gift)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = -half; z <= half; z++) {
      if (z === -half && sealed) continue
      expect(at(4, 1, z)).toBe(Block.Water)
      expect(at(4, 2, z)).toBe(Block.Water)
    }
    expect(at(1, 1, 0)).toBe(stone)
    expect(at(1, 2, 0)).toBe(altarGift(gift))
    expect(at(slab.x0, 1, 0)).toBe(stone)
    if (size === 'Gross') expect(at(-2, 1, 0)).toBe(stone)
    else expect(at(-2, 1, 0)).toBeUndefined()
    expect(at(-3, 3, 0)).toBe(Block.GlowMoss)
    expect(at(6, 1, 0)).toBe(Block.Water)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Opal }))
  }
  expect(sizes.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(gifts.size).toBe(3)
  expect(seals.size).toBe(2)
})
