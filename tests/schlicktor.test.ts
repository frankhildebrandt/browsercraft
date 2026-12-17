import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import gate, { siltStone } from '../src/world/prefabs/island/definitions/reef/submerged-ruin/schlicktor'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the silt gate keeps an air passage and a pearl cache', () => {
  const widths = new Set<string>()
  const stones = new Set<string>()
  const silts = new Set<string>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(gate, [4, 70, 8], seedHash(`Schlicktor ${seed}`),
      prefabPalette('suedsee', gate, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const width = String(p.configuration.get('Breite'))
    const rock = String(p.configuration.get('Stein')) as 'Kalk' | 'Travertin' | 'Basalt'
    const silt = String(p.configuration.get('Schlamm'))
    const stone = siltStone(rock)
    const sealed = p.configuration.get('Verschluss') === 'Eichentor'
    widths.add(width)
    stones.add(rock)
    silts.add(silt)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (const z of [0, 1, 2, 3]) {
      expect(at(0, 1, z)).toBe(Block.Water)
      expect(at(0, 2, z)).toBe(Block.Water)
    }
    if (!sealed) expect(at(0, 1, -1)).toBe(Block.Water)
    expect(at(0, 4, 0)).toBe(stone)
    expect(at(2, 2, 0)).toBe(stone)
    expect(at(1, 2, 0)).toBe(width === 'Weit' ? Block.Water : stone)
    expect(at(0, 0, 1)).toBe(Block.Sand)
    if (silt === 'Dick') expect(at(2, 1, 2)).toBe(Block.RedClay)
    else expect(at(2, 1, 2)).toBeUndefined()
    if (silt === 'Bewachsen') expect(at(-2, 3, 0)).toBe(Block.RibbonKelp)
    else expect(at(-2, 3, 0)).toBe(stone)
    expect(at(2, 1, -2)).toBe(Block.Water)
    expect(at(-3, 5, 0)).toBe(Block.GlowMoss)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.BrinePearl }))
  }
  expect(widths.size).toBe(2)
  expect(stones.size).toBe(3)
  expect(silts.size).toBe(3)
  expect(seals.size).toBe(2)
})
