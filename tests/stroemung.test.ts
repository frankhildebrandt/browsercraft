import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import hall, { hallHalf, hallStone } from '../src/world/prefabs/island/definitions/underwater/reef-arcade/halle-der-stroemung'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the current hall keeps a walk beside the channel and a windgrain cache', () => {
  const lengths = new Set<string>()
  const stones = new Set<string>()
  const currents = new Set<string>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(hall, [4, 70, 8], seedHash(`Strömung ${seed}`),
      prefabPalette('suedsee', hall, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const length = String(p.configuration.get('Länge')) as 'Kurz' | 'Mittel' | 'Lang'
    const rock = String(p.configuration.get('Stein')) as 'Kalk' | 'Basalt' | 'Marmor'
    const current = String(p.configuration.get('Strom'))
    const stone = hallStone(rock)
    const half = hallHalf(length)
    const sealed = p.configuration.get('Verschluss') === 'Eichentor'
    lengths.add(length)
    stones.add(rock)
    currents.add(current)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (const z of [0, 1, 2, half]) {
      expect(at(0, 1, z)).toBe(Block.Water)
      expect(at(0, 2, z)).toBe(Block.Water)
    }
    if (!sealed) expect(at(0, 1, -half)).toBe(Block.Water)
    expect(at(-2, 2, 0)).toBe(stone)
    expect(at(0, 4, 1)).toBe(Block.SlateRoof)
    expect(at(0, 4, 0)).toBe(Block.Water)
    if (current === 'Still') expect(at(2, 0, 0)).toBe(Block.Sand)
    else expect(at(2, 0, 0)).toBe(Block.Water)
    if (current === 'Leuchtend') expect(at(2, 1, 0)).toBe(Block.GlowMoss)
    else expect(at(-2, 5, 0)).toBe(Block.GlowMoss)
    if (length === 'Lang') expect(at(-2, 2, 5)).toBe(stone)
    else expect(at(-2, 2, 5)).toBeUndefined()
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Windgrain }))
  }
  expect(lengths.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(currents.size).toBe(3)
  expect(seals.size).toBe(2)
})
