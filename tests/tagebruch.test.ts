import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import pit, { benchBlock } from '../src/world/prefabs/island/definitions/mountain/mine/tagebruch'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the open pit leaves the floor clear inside the benches', () => {
  const rings = new Set<string | number | undefined>()
  const stones = new Set<string | number | undefined>()
  const soles = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(pit, [4, 70, 8], seedHash(`Tagebruch ${seed}`),
      prefabPalette('klippen', pit, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const ring = String(p.configuration.get('Bänke')) as 'Eine' | 'Zwei' | 'Drei'
    const rock = String(p.configuration.get('Stein')) as 'Granit' | 'Basalt' | 'Kalk'
    const sole = String(p.configuration.get('Sohle')) as 'Trocken' | 'Nass' | 'Erz'
    const bench = benchBlock(rock)
    rings.add(ring)
    stones.add(rock)
    soles.add(sole)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = -3; z <= 4; z++) {
      if (z === 4 && p.configuration.get('Verschluss') === 'Brettertor') continue
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    expect(at(0, 4, 0)).toBe(Block.Air)
    expect(at(2, 1, 1)).toBe(bench)
    if (ring === 'Eine') expect(at(3, 2, 1)).not.toBe(bench)
    else expect(at(3, 2, 1)).toBe(bench)
    if (ring === 'Drei') expect(at(4, 3, 1)).toBe(bench)
    else expect(at(4, 3, 1)).not.toBe(bench)
    if (sole === 'Erz') expect(at(0, 2, -4)).toBe(Block.IronOre)
    else expect(at(0, 2, -4)).toBe(bench)
    if (sole === 'Nass') expect(at(2, 0, 0)).toBe(Block.Water)
    else expect(at(2, 0, 0)).toBe(p.palette.stone)
    expect(at(1, 2, 1)).toBe(Block.GlowMoss)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.IronIngot }))
  }
  expect(rings.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(soles.size).toBe(3)
  expect(seals.size).toBe(2)
})
