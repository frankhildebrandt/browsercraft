import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import circle, { circleRadius, circleStone, onSkyRing, skyMark } from '../src/world/prefabs/island/definitions/mountain/observatory/himmelskreis'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the sky circle keeps a path to the compass and a marked north stone', () => {
  const rings = new Set<string | number | undefined>()
  const marks = new Set<string | number | undefined>()
  const stones = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 48; seed++) {
    const p = new IslandPrefab(circle, [4, 70, 8], seedHash(`Himmelskreis ${seed}`),
      prefabPalette('klippen', circle, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const ring = String(p.configuration.get('Kreis')) as 'Klein' | 'Mittel' | 'Gross'
    const markName = String(p.configuration.get('Himmelszeichen')) as 'Sonne' | 'Mond' | 'Stern'
    const rock = String(p.configuration.get('Stein')) as 'Kalk' | 'Basalt' | 'Schiefer'
    const radius = circleRadius(ring)
    const stone = circleStone(rock)
    const mark = skyMark(markName)
    rings.add(ring)
    marks.add(markName)
    stones.add(rock)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = 0; z <= radius; z++) {
      if (z === radius && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    expect(at(0, 0, 0)).toBe(Block.CompassMosaic)
    expect(at(0, 4, -radius)).toBe(stone)
    expect(at(0, 5, -radius)).toBe(mark)
    expect(at(radius, 2, 0)).toBe(Block.DockBrass)
    expect(onSkyRing(radius, 0, radius)).toBe(true)
    expect(at(radius, 1, 0)).toBe(stone)
    expect(at(0, 1, radius)).not.toBe(stone)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Crystal }))
  }
  expect(rings.size).toBe(3)
  expect(marks.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(seals.size).toBe(2)
})
