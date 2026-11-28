import { expect, test } from 'vitest'
import { Terrain } from '../src/world/terrain'
import { Block, Item } from '../src/world/block-ids'
import { bluffFloor } from '../src/world/prefabs/island/parts/totem-city/site'
import { seedHash } from '../src/world/noise'
import city, { TOTEM_CITY_HALF } from '../src/world/prefabs/island/definitions/field/landmarks/totemstadt'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the bluff city connects its bridge, opal cache and council lodge across seeds and rotations', () => {
  const hides = new Set<string>()
  const poles = new Set<string>()
  const norths = new Set<string>()
  const seals = new Set<string>()
  for (let seed = 0; seed < 24; seed++) {
    const p = new IslandPrefab(city, [0, 70, -40], seedHash(`Totemstadt ${seed}`),
      prefabPalette('steppe', city, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    hides.add(String(p.configuration.get('Haut')))
    poles.add(String(p.configuration.get('Pfähle')))
    norths.add(String(p.configuration.get('Nord')))
    seals.add(String(p.configuration.get('Verschluss')))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    expect(p.maxX - p.minX + 1).toBeGreaterThanOrEqual(TOTEM_CITY_HALF * 2 - 4)
    expect(p.maxZ - p.minZ + 1).toBeGreaterThanOrEqual(TOTEM_CITY_HALF * 2 - 8)
    for (let z = 4; z <= 45; z++) {
      expect(at(0, 1, z)).toBe(Block.Air)
      expect([Block.BluffTrail, Block.Boards]).toContain(at(0, 0, z))
    }
    expect(at(0, -2, 41)).toBe(Block.Air)
    expect(at(0, 0, 41)).toBe(Block.Boards)
    expect(at(-6, 1, 9)).toBe(Block.GlowMoss)
    expect(at(-7, 11, 8)).toBe(Block.TotemEye)
    expect(at(-5, 11, 8)).toBe(Block.TotemEye)
    for (let z = -19; z <= -5; z++) {
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    expect(at(0, 0, -19)).toBe(Block.CedarBoards)
    expect(at(0, 4, -5)).toBe(Block.HideFringe)
    expect(at(6, 1, -19)).toBe(Block.Rawhide)
    if (p.configuration.get('Verschluss') === 'Eichentor') expect(at(0, 1, 46)).toBe(Block.OakGate + (seed % 4) % 2)
    else expect(at(0, 1, 46)).toBe(Block.Air)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Opal }))
  }
  expect(hides.size).toBe(3)
  expect(poles.size).toBe(2)
  expect(norths.size).toBe(2)
  expect(seals.size).toBe(2)
})

test('a level centre cannot conceal a hillside over the lodges or a submerged landing', () => {
  const site = { surface: () => 61, waterlineAt: () => 20 }
  expect(bluffFloor(site, 0, 0)).toBe(64)
  expect(bluffFloor({ ...site, surface: x => x > 15 ? 108 : 61 }, 0, 0)).toBeUndefined()
  expect(bluffFloor({ ...site, surface: (_, z) => z >= 47 ? 18 : 61 }, 0, 0)).toBeUndefined()
})

test('the mammoth forest keeps both its totem city and the starter clearing', () => {
  const terrain = new Terrain('mammutwald:Revier')
  const camp = terrain.prefabs.find(prefab => prefab.design === city)
  expect(camp).toBeDefined()
  expect(camp!.maxX < -10 || camp!.minX > 10 || camp!.maxZ < -10 || camp!.minZ > 10).toBe(true)
})
