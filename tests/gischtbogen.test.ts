import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import archway, { archMaterial, archRows } from '../src/world/prefabs/island/definitions/shore/shore-arch/gischtbogen'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the spray arch keeps a passage under every bay and a pearl cache beside it', () => {
  const counts = new Set<number>()
  const stones = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 48; seed++) {
    const p = new IslandPrefab(archway, [4, 70, 8], seedHash(`Gischtbogen ${seed}`),
      prefabPalette('klippen', archway, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const count = Number(p.configuration.get('Bögen')) as 1 | 2 | 3
    const rock = String(p.configuration.get('Stein')) as 'Granit' | 'Basalt' | 'Holz'
    const material = archMaterial(rock)
    counts.add(count)
    stones.add(rock)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = -1; z <= 2; z++) {
      if (z === 0 && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    for (const row of archRows(count)) expect(at(-2, 1, row)).toBe(material)
    expect(at(2, 4, 0)).toBe(Block.QuartzLantern)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.BrinePearl }))
  }
  expect(counts.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(seals.size).toBe(2)
})
