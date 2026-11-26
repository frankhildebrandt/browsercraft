import { expect, test } from 'vitest'
import { GENERATOR_VERSION } from '../src/world/grid'
import { Block, Item } from '../src/world/block-ids'
import { islandLayoutSeed } from '../src/world/expedition-density'
import { seedHash } from '../src/world/noise'
import city, { ringRadius, spireTop, violetCityAppears, wallBlock } from '../src/world/prefabs/island/definitions/field/landmarks/violetter-kranz'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the violet ring city keeps the cross street open up to the citadel', () => {
  const rings = new Set<string | number | undefined>()
  const towers = new Set<string | number | undefined>()
  const walls = new Set<string | number | undefined>()
  const wards = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(city, [4, 70, 8], seedHash(`Violetter Kranz ${seed}`),
      prefabPalette('steppe', city, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const ring = String(p.configuration.get('Kranz')) as 'Eng' | 'Weit'
    const tower = String(p.configuration.get('Turm')) as 'Niedrig' | 'Hoch' | 'Zwilling'
    const wallName = String(p.configuration.get('Mauer')) as 'Violett' | 'Marmor' | 'Basalt'
    const ward = String(p.configuration.get('Viertel'))
    const radius = ringRadius(ring)
    const wall = wallBlock(wallName)
    rings.add(ring)
    towers.add(tower)
    walls.add(wallName)
    wards.add(ward)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = 1; z <= radius; z++) {
      if (z === radius && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    expect(at(3, 8, radius - 1)).toBe(wall)
    if (ring === 'Eng') expect(at(3, 8, 13)).not.toBe(wall)
    expect(at(0, spireTop(tower), -2)).toBe(Block.Amethyst)
    if (tower !== 'Hoch') expect(at(0, 15, -2)).not.toBe(Block.Amethyst)
    if (tower === 'Zwilling') expect(at(3, 12, -2)).toBe(Block.DockBrass)
    else expect(at(3, 12, -2)).not.toBe(Block.DockBrass)
    expect(at(6, 1, 6)).toBe(Block.FreightCrate)
    expect(at(-6, 1, 6)).toBe(Block.WoodenSeat)
    expect(at(6, 1, -6)).toBe(Block.Bookcase)
    expect(at(-6, 0, -6)).toBe(Block.Water)
    expect(at(1, 2, 2)).toBe(Block.GlowMoss)
    const lantern = ward === 'Markt' ? [6, 6] : ward === 'Herberge' ? [-6, 6] : ward === 'Bibliothek' ? [6, -6] : [-6, -6]
    expect(at(lantern[0], 4, lantern[1])).toBe(Block.PaperLantern)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Opal }))
  }
  expect(rings.size).toBe(2)
  expect(towers.size).toBe(3)
  expect(walls.size).toBe(3)
  expect(wards.size).toBe(4)
  expect(seals.size).toBe(2)
})

test('the violet ring city stays rare', () => {
  let hits = 0
  for (let n = 0; n < 500; n++) {
    const layout = islandLayoutSeed(`steppe:Violetter Kranz ${n}~reich`, GENERATOR_VERSION)
    if (violetCityAppears(seedHash(layout))) hits++
  }
  expect(hits).toBeGreaterThan(8)
  expect(hits).toBeLessThan(40)
})
