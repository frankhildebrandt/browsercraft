import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import mouth, { mouthHalf, mouthLength, postBlock, postRows } from '../src/world/prefabs/island/definitions/mountain/mine/mundloch-mit-seilpfosten'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the rope posts stand outside a walkable mine mouth', () => {
  const depths = new Set<string | number | undefined>()
  const counts = new Set<string | number | undefined>()
  const woods = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(mouth, [4, 70, 8], seedHash(`Seilpfosten ${seed}`),
      prefabPalette('klippen', mouth, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const depth = String(p.configuration.get('Tiefe')) as 'Kurz' | 'Mittel' | 'Lang'
    const count = String(p.configuration.get('Pfosten')) as 'Zwei' | 'Vier' | 'Sechs'
    const wood = String(p.configuration.get('Pfostenart')) as 'Holz' | 'Stein' | 'Granit'
    const l = mouthLength(depth)
    const post = postBlock(wood, p.palette.stone, p.palette.beam)
    depths.add(depth)
    counts.add(count)
    woods.add(wood)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = 1 - l; z <= l; z++) {
      if (z === l && p.configuration.get('Verschluss') === 'Brettertor') continue
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    expect(at(0, 4, 0)).not.toBe(p.palette.stone)
    expect(at(0, 2, -l)).toBe(p.palette.stone)
    if (depth !== 'Lang') expect(at(0, 2, -5)).not.toBe(p.palette.stone)
    for (const z of postRows(count, l)) {
      expect(at(3, 5, z)).toBe(post)
      expect(at(3, 3, z)).toBe(Block.RootWicker)
      expect(at(3, 6, z)).toBe(Block.RopeCoil)
      expect(at(-3, 5, z)).toBe(post)
    }
    if (count === 'Zwei') expect(at(3, 6, l + 3)).not.toBe(Block.RopeCoil)
    if (count !== 'Sechs') expect(at(3, 6, l - 1)).not.toBe(Block.RopeCoil)
    expect(at(3, 1, l)).toBe(Block.RopeCoil)
    expect(at(mouthHalf - 1, 2, 1)).toBe(Block.GlowMoss)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.SilverIngot }))
  }
  expect(depths.size).toBe(3)
  expect(counts.size).toBe(3)
  expect(woods.size).toBe(3)
  expect(seals.size).toBe(2)
})
