import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import passage, { passageStone, passageZs } from '../src/world/prefabs/island/definitions/underwater/reef-arcade/alter-steingang'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the old stone passage keeps a walk under the arches and a silver cache', () => {
  const bays = new Set<number>()
  const stones = new Set<string>()
  const growths = new Set<string>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(passage, [4, 70, 8], seedHash(`Steingang ${seed}`),
      prefabPalette('suedsee', passage, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const count = Number(p.configuration.get('Bögen')) as 1 | 2 | 3
    const rock = String(p.configuration.get('Stein')) as 'Kalk' | 'Travertin' | 'Basalt'
    const growth = String(p.configuration.get('Bewuchs'))
    const stone = passageStone(rock)
    const zs = passageZs(count)
    const sealed = p.configuration.get('Verschluss') === 'Eichentor'
    bays.add(count)
    stones.add(rock)
    growths.add(growth)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (const z of [-3, -2, -1, 0, 1, 2, 3, 4]) {
      expect(at(0, 1, z)).toBe(Block.Water)
      expect(at(0, 2, z)).toBe(Block.Water)
    }
    if (!sealed) expect(at(0, 1, -4)).toBe(Block.Water)
    expect(at(2, 2, zs[0])).toBe(stone)
    expect(at(0, 4, zs[0])).toBe(Block.SlateRoof)
    if (growth === 'Tang') expect(at(2, 4, zs[0])).toBe(Block.RibbonKelp)
    if (growth === 'Moos') expect(at(-2, 3, zs[0])).toBe(Block.GlowMoss)
    else expect(at(-2, 5, zs[0])).toBe(Block.GlowMoss)
    if (count === 1) expect(at(2, 2, 2)).toBeUndefined()
    expect(at(3, 1, 0)).toBe(Block.Water)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.SilverIngot }))
  }
  expect(bays.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(growths.size).toBe(3)
  expect(seals.size).toBe(2)
})
