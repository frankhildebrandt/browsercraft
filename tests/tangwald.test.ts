import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import gate, { kelpCrown, kelpStone, kelpTop, kelpZs } from '../src/world/prefabs/island/definitions/underwater/reef-arcade/tor-am-tangwald'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the kelp gate keeps a walk between the posts and a dewcaps cache', () => {
  const woods = new Set<string>()
  const stones = new Set<string>()
  const crowns = new Set<string>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(gate, [4, 70, 8], seedHash(`Tangwald ${seed}`),
      prefabPalette('suedsee', gate, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const wood = String(p.configuration.get('Wald')) as 'Dünn' | 'Dicht' | 'Hoch'
    const rock = String(p.configuration.get('Stein')) as 'Kalk' | 'Travertin' | 'Basalt'
    const crown = String(p.configuration.get('Krone')) as 'Kahl' | 'Tang' | 'Laterne'
    const stone = kelpStone(rock)
    const zs = kelpZs(wood)
    const sealed = p.configuration.get('Verschluss') === 'Eichentor'
    woods.add(wood)
    stones.add(rock)
    crowns.add(crown)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (const z of [-2, -1, 0, 1, 2, 3, 4]) {
      expect(at(0, 1, z)).toBe(Block.Water)
      expect(at(0, 2, z)).toBe(Block.Water)
    }
    if (!sealed) expect(at(0, 1, -3)).toBe(Block.Water)
    expect(at(2, 2, 0)).toBe(stone)
    expect(at(0, 4, 0)).toBe(stone)
    expect(at(3, 1, zs[0])).toBe(stone)
    expect(at(3, 2, zs[0])).toBe(Block.RibbonKelp)
    if (wood === 'Dünn') expect(at(3, 1, -1)).toBeUndefined()
    else expect(at(3, 2, -1)).toBe(Block.RibbonKelp)
    if (wood === 'Hoch') expect(at(3, kelpTop(wood), zs[0])).toBe(Block.RibbonKelp)
    else expect(at(3, 4, zs[0])).toBeUndefined()
    const cap = kelpCrown(crown)
    if (cap === undefined) expect(at(0, 5, 0)).toBeUndefined()
    else expect(at(0, 5, 0)).toBe(cap)
    expect(at(-2, 5, 1)).toBe(Block.GlowMoss)
    expect(at(4, 1, 0)).toBe(Block.Water)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Dewcaps }))
  }
  expect(woods.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(crowns.size).toBe(3)
  expect(seals.size).toBe(2)
})
