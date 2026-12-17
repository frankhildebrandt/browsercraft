import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import pillars, { pillarHeight, pillarStone, pillarZs } from '../src/world/prefabs/island/definitions/underwater/reef-arcade/pfeiler-der-tiefsee'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the deep pillars keep a flat aisle and a titanium cache', () => {
  const counts = new Set<number>()
  const stones = new Set<string>()
  const lights = new Set<string>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(pillars, [4, 70, 8], seedHash(`Tiefsee ${seed}`),
      prefabPalette('suedsee', pillars, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const count = Number(p.configuration.get('Pfeiler')) as 2 | 3 | 4
    const rock = String(p.configuration.get('Stein')) as 'Basalt' | 'Travertin' | 'Schiefer'
    const light = String(p.configuration.get('Licht'))
    const stone = pillarStone(rock)
    const zs = pillarZs(count)
    const sealed = p.configuration.get('Verschluss') === 'Eichentor'
    counts.add(count)
    stones.add(rock)
    lights.add(light)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (const z of [-3, -2, -1, 0, 1, 2, 3, 4]) {
      expect(at(0, 1, z)).toBe(Block.Water)
      expect(at(0, 2, z)).toBe(Block.Water)
    }
    if (!sealed) expect(at(0, 1, -4)).toBe(Block.Water)
    expect(at(-2, 2, zs[0])).toBe(stone)
    expect(at(-2, pillarHeight(0), zs[0])).toBe(Block.SlateRoof)
    expect(at(2, pillarHeight(0), zs[1])).toBe(stone)
    const last = zs.length - 1
    if (light === 'Laterne') expect(at(2, pillarHeight(last), zs[last])).toBe(Block.QuartzLantern)
    else if (light === 'Leuchten') expect(at(2, pillarHeight(0), zs[0])).toBe(Block.GlowMoss)
    else expect(at(2, pillarHeight(last), zs[last])).toBe(Block.SlateRoof)
    expect(at(-2, pillarHeight(0) + 1, zs[0])).toBe(Block.GlowMoss)
    expect(at(3, 1, 0)).toBe(Block.Water)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.TitaniumIngot }))
  }
  expect(counts.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(lights.size).toBe(3)
  expect(seals.size).toBe(2)
})
