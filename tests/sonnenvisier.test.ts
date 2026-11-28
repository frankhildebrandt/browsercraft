import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import sight, { onRing, ringRadius, sightBlock, sightRise } from '../src/world/prefabs/island/definitions/mountain/observatory/sonnenvisier'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the sun sight leaves the ring open up to the lens', () => {
  const rings = new Set<string | number | undefined>()
  const sights = new Set<string | number | undefined>()
  const stones = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(sight, [4, 70, 8], seedHash(`Sonnenvisier ${seed}`),
      prefabPalette('klippen', sight, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const ring = String(p.configuration.get('Ring')) as 'Klein' | 'Mittel' | 'Gross'
    const visier = String(p.configuration.get('Visier')) as 'Niedrig' | 'Hoch' | 'Doppelt'
    const rock = String(p.configuration.get('Stein')) as 'Kalk' | 'Marmor' | 'Sonnenstein'
    const radius = ringRadius(ring)
    const rise = sightRise(visier)
    const stone = sightBlock(rock)
    rings.add(ring)
    sights.add(visier)
    stones.add(rock)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    expect(onRing(0, radius, radius)).toBe(false)
    for (let z = 1 - radius; z <= radius; z++) {
      if (z === radius && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    expect(at(radius, 1, 0)).toBe(stone)
    if (radius < 4) expect(at(4, 1, 0)).not.toBe(stone)
    expect(at(0, rise, -radius)).toBe(stone)
    expect(at(0, rise + 1, -radius)).toBe(Block.Sunlens)
    if (visier !== 'Hoch') expect(at(0, 5, -radius)).not.toBe(Block.Sunlens)
    if (visier === 'Doppelt') expect(at(2, 3, 0)).toBe(Block.Sunlens)
    else expect(at(2, 3, 0)).not.toBe(Block.Sunlens)
    expect(at(1, 2, 1)).toBe(Block.GlowMoss)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Sunprism }))
  }
  expect(rings.size).toBe(3)
  expect(sights.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(seals.size).toBe(2)
})
