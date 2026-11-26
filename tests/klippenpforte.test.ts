import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import gate, { gateHalf, gateStone } from '../src/world/prefabs/island/definitions/shore/shore-arch/klippenpforte'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the cliff gate keeps a walk through the portal and a caper cache', () => {
  const widths = new Set<string>()
  const stones = new Set<string>()
  const crowns = new Set<string>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 72; seed++) {
    const p = new IslandPrefab(gate, [4, 70, 8], seedHash(`Klippenpforte ${seed}`),
      prefabPalette('suedsee', gate, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const width = String(p.configuration.get('Breite')) as 'Schmal' | 'Weit'
    const rock = String(p.configuration.get('Stein')) as 'Basalt' | 'Granit' | 'Schiefer'
    const crown = String(p.configuration.get('Krone'))
    const stone = gateStone(rock)
    const half = gateHalf(width)
    widths.add(width)
    stones.add(rock)
    crowns.add(crown)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (const z of [0, 1, 2, 3, 4]) {
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    if (p.configuration.get('Verschluss') !== 'Eichentor') expect(at(0, 1, -1)).toBe(Block.Air)
    expect(at(0, 4, 0)).toBe(stone)
    expect(at(half, 8, 0)).toBe(stone)
    expect(at(1, 2, 0)).toBe(width === 'Weit' ? Block.Air : stone)
    expect(at(2, 5, 0)).toBe(Block.SlateRoof)
    if (crown === 'Zinne') expect(at(2, 6, 0)).toBe(stone)
    else expect(at(2, 6, 0)).toBeUndefined()
    if (crown === 'Laterne') expect(at(0, 5, 0)).toBe(Block.QuartzLantern)
    else expect(at(0, 5, 0)).toBe(Block.SlateRoof)
    if (crown === 'Fahne') expect(at(half, 9, 0)).toBe(Block.CobaltVane)
    expect(at(2, 0, -2)).toBe(Block.Water)
    expect(at(-half, 4, 2)).toBe(Block.GlowMoss)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.CliffCapers }))
  }
  expect(widths.size).toBe(2)
  expect(stones.size).toBe(3)
  expect(crowns.size).toBe(3)
  expect(seals.size).toBe(2)
})
