import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import wheel, { onSpoke, wheelHub, wheelRadius, wheelStone } from '../src/world/prefabs/island/definitions/mountain/observatory/sonnenrad-auf-dem-gipfel'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the sun wheel keeps a south path, spokes and a hub', () => {
  const rings = new Set<string | number | undefined>()
  const spokes = new Set<string | number | undefined>()
  const hubs = new Set<string | number | undefined>()
  const stones = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 64; seed++) {
    const p = new IslandPrefab(wheel, [4, 70, 8], seedHash(`Sonnenrad ${seed}`),
      prefabPalette('klippen', wheel, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const ring = String(p.configuration.get('Rad')) as 'Klein' | 'Gross'
    const spokeName = String(p.configuration.get('Speichen')) as 'Kreuz' | 'Acht'
    const hubName = String(p.configuration.get('Nabe')) as 'Linse' | 'Bernstein' | 'Glut'
    const rock = String(p.configuration.get('Stein')) as 'Sandstein' | 'Marmor' | 'Messing'
    const radius = wheelRadius(ring)
    const door = Number(p.configuration.get('TürZ'))
    const stone = wheelStone(rock)
    rings.add(ring)
    spokes.add(spokeName)
    hubs.add(hubName)
    stones.add(rock)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = 2; z <= door; z++) {
      if (z === door && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    expect(at(0, 3, 0)).toBe(wheelHub(hubName))
    expect(at(-2, 1, 0)).toBe(stone)
    expect(onSpoke(-2, 0, radius, spokeName === 'Acht')).toBe(true)
    if (spokeName === 'Acht') expect(at(1, 1, 1)).toBe(stone)
    else expect(at(1, 1, 1)).not.toBe(stone)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.GoldIngot }))
  }
  expect(rings.size).toBe(2)
  expect(spokes.size).toBe(2)
  expect(hubs.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(seals.size).toBe(2)
})
