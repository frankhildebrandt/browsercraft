import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import city, { TOTEM_CITY_HALF, hideBlock } from '../src/world/prefabs/island/definitions/field/landmarks/totemstadt'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the totem city keeps a hundred-block avenue between hide tents and an opal cache', () => {
  const hides = new Set<string>()
  const poles = new Set<string>()
  const norths = new Set<string>()
  const seals = new Set<string>()
  for (let seed = 0; seed < 24; seed++) {
    const p = new IslandPrefab(city, [0, 70, -40], seedHash(`Totemstadt ${seed}`),
      prefabPalette('steppe', city, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const hide = hideBlock(String(p.configuration.get('Haut')) as 'Ocker' | 'Rot' | 'Leder')
    hides.add(String(p.configuration.get('Haut')))
    poles.add(String(p.configuration.get('Pfähle')))
    norths.add(String(p.configuration.get('Nord')))
    seals.add(String(p.configuration.get('Verschluss')))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    expect(p.maxX - p.minX + 1).toBeGreaterThanOrEqual(TOTEM_CITY_HALF * 2 - 4)
    expect(p.maxZ - p.minZ + 1).toBeGreaterThanOrEqual(TOTEM_CITY_HALF * 2 - 8)
    for (let z = 4; z <= 45; z++) {
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 0, z)).toBe(Block.Boards)
    }
    expect(at(12, 1, 12)).toBe(hide)
    expect(at(8, 7, 14)).toBe(Block.RootTotem)
    expect(at(8, 2, 14)).toBe(p.configuration.get('Pfähle') === 'Bemalt' ? Block.FlemishBrick : Block.Log)
    expect(at(8, 3, 14)).toBe(Block.GlowMoss)
    if (p.configuration.get('Nord') === 'Langhaus') expect(at(0, 5, -32)).toBe(hide)
    else expect(at(0, 15, -36)).toBe(Block.Amethyst)
    if (p.configuration.get('Verschluss') === 'Eichentor') expect(at(0, 1, 46)).toBe(Block.OakGate + (seed % 4) % 2)
    else expect(at(0, 1, 46)).toBe(Block.Air)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Opal }))
  }
  expect(hides.size).toBe(3)
  expect(poles.size).toBe(2)
  expect(norths.size).toBe(2)
  expect(seals.size).toBe(2)
})
