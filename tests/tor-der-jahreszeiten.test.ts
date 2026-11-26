import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import gate from '../src/world/prefabs/island/definitions/field/monument/tor-der-jahreszeiten'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the season gate keeps a clear walk and varies the four offerings', () => {
  const seasons = new Set<string | number | undefined>()
  const keeps = new Set<string | number | undefined>()
  const conditions = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  const cuts = new Set<string | number | undefined>()
  for (let seed = 0; seed < 48; seed++) {
    const p = new IslandPrefab(gate, [12, 64, -20], seedHash(`Jahreszeiten ${seed}`),
      prefabPalette('temperate', gate, seed), () => 60, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const length = Number(p.configuration.get('Hoflänge'))
    const season = p.configuration.get('Jahreszeit')
    const doorX = Number(p.configuration.get('TürX'))
    const doorY = Number(p.configuration.get('TürY'))
    const doorZ = Number(p.configuration.get('TürZ'))
    const chestX = Number(p.configuration.get('KistenX'))
    const chestY = Number(p.configuration.get('KistenY'))
    const chestZ = Number(p.configuration.get('KistenZ'))
    const sealed = p.configuration.get('Verschluss') === 'Eichentor'
    seasons.add(season)
    keeps.add(p.configuration.get('Fund'))
    conditions.add(p.configuration.get('Erhaltung'))
    seals.add(p.configuration.get('Verschluss'))
    cuts.add(p.configuration.get('Zuschnitt'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = 1; z <= length; z++) {
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    expect(at(0, 0, 0)).toBe(Block.CompassMosaic)
    expect(at(-2, 2, 2)).toBe(Block.RootGreenGlass + p.rotation % 2)
    expect(at(2, 2, 2)).toBe(Block.RootAmberGlass + p.rotation % 2)
    expect(at(2, 1, 4)).toBe(Block.HayBale)
    expect(at(-2, 1, 4)).toBe(Block.Snow)
    if (season === 'Frühling') expect(at(-2, 3, 2)).toBe(Block.GlowMoss)
    if (season === 'Sommer') expect(at(2, 3, 2)).toBe(Block.QuartzLantern)
    if (season === 'Herbst') expect(at(2, 2, 4)).toBe(Block.HayBale)
    if (season === 'Winter') expect(at(-2, 2, 4)).toBe(Block.Ice)
    if (sealed) {
      const oak = at(doorX, doorY, doorZ)
      expect(oak).toBeGreaterThanOrEqual(Block.OakGate)
      expect(oak).toBeLessThan(Block.OakGate + 4)
    } else expect(at(doorX, doorY, doorZ)).toBe(Block.Air)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Crystal }))
    expect(at(chestX, chestY, chestZ)).toBe(Block.Chest)
    expect(at(1, 1, 3)).toBe(Block.GlowMoss)
  }
  expect(seasons.size).toBe(4)
  expect(keeps.size).toBe(3)
  expect(conditions.size).toBe(3)
  expect(seals.size).toBe(2)
  expect(cuts.size).toBe(2)
})
