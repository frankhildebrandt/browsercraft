import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import columns, { aisleHalf, aisleStone, aisleZs, shaftHeight } from '../src/world/prefabs/island/definitions/reef/submerged-ruin/saeulen-unter-wasser'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the drowned columns keep an aisle between uneven shafts and a sapphire cache', () => {
  const counts = new Set<number>()
  const stones = new Set<string>()
  const crowns = new Set<string>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(columns, [4, 70, 8], seedHash(`Säulen unter Wasser ${seed}`),
      prefabPalette('suedsee', columns, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const count = Number(p.configuration.get('Reihen')) as 3 | 4 | 5
    const rock = String(p.configuration.get('Stein')) as 'Kalk' | 'Travertin' | 'Marmor'
    const crown = String(p.configuration.get('Krone'))
    const stone = aisleStone(rock)
    const half = aisleHalf(count)
    const zs = aisleZs(count)
    const mid = Math.floor(zs.length / 2)
    const sealed = p.configuration.get('Verschluss') === 'Eichentor'
    counts.add(count)
    stones.add(rock)
    crowns.add(crown)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = -half; z <= half; z++) {
      if (z === -half && sealed) continue
      expect(at(0, 1, z)).toBe(Block.Water)
      expect(at(0, 2, z)).toBe(Block.Water)
    }
    expect(at(-2, 2, zs[0])).toBe(stone)
    expect(at(2, 2, zs[1])).toBe(stone)
    expect(at(2, shaftHeight(0), zs[1])).toBe(stone)
    if (crown === 'Tang') expect(at(-2, shaftHeight(0), zs[0])).toBe(Block.RibbonKelp)
    else expect(at(-2, shaftHeight(0), zs[0])).toBe(Block.SlateRoof)
    if (crown === 'Muschel') expect(at(2, shaftHeight(mid), zs[mid])).toBe(Block.ShellRelief)
    else expect(at(2, shaftHeight(mid), zs[mid])).toBe(Block.SlateRoof)
    expect(at(-2, shaftHeight(0) + 1, zs[0])).toBe(Block.GlowMoss)
    expect(at(3, 2, 0)).toBe(Block.Water)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Sapphire }))
  }
  expect(counts.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(crowns.size).toBe(3)
  expect(seals.size).toBe(2)
})
