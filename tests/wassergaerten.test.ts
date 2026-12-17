import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import garden, { bedPlant, bedStone, bedZs } from '../src/world/prefabs/island/definitions/underwater/sunken-sanctuary/wassergaerten'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the water gardens keep a walk between the beds and an oat cache', () => {
  const counts = new Set<number>()
  const stones = new Set<string>()
  const plants = new Set<string>()
  const waters = new Set<string>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(garden, [4, 70, 8], seedHash(`Garten ${seed}`),
      prefabPalette('suedsee', garden, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const count = Number(p.configuration.get('Beete')) as 2 | 3 | 4
    const rock = String(p.configuration.get('Stein')) as 'Kalk' | 'Travertin' | 'Basalt'
    const plantName = String(p.configuration.get('Pflanze')) as 'Tang' | 'Stern' | 'Laterne'
    const water = String(p.configuration.get('Nässe'))
    const stone = bedStone(rock)
    const plant = bedPlant(plantName)
    const zs = bedZs(count)
    const sealed = p.configuration.get('Verschluss') === 'Eichentor'
    counts.add(count)
    stones.add(rock)
    plants.add(plantName)
    waters.add(water)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (const z of [-3, -2, -1, 0, 1, 2, 3, 4]) {
      expect(at(0, 1, z)).toBe(Block.Water)
      expect(at(0, 2, z)).toBe(Block.Water)
    }
    if (!sealed) expect(at(0, 1, -4)).toBe(Block.Water)
    expect(at(3, 1, zs[0])).toBe(stone)
    expect(at(2, 1, zs[0])).toBe(plant)
    if (water === 'Nass') expect(at(2, 0, zs[0])).toBe(Block.Water)
    else expect(at(2, 0, zs[0])).toBe(Block.Sand)
    if (water === 'Feucht') expect(at(3, 2, zs[0])).toBe(Block.GlowMoss)
    else expect(at(-3, 2, zs[0])).toBe(Block.GlowMoss)
    if (count === 2) expect(at(2, 1, 0)).toBeUndefined()
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.HarborOats }))
  }
  expect(counts.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(plants.size).toBe(3)
  expect(waters.size).toBe(3)
  expect(seals.size).toBe(2)
})
