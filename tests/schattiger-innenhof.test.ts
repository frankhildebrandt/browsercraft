import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import court from '../src/world/prefabs/island/definitions/field/court/schattiger-innenhof'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the shady court keeps a dry gallery beside the pool and varies shade, niches, age and wear', () => {
  const widths = new Set<number>()
  const lengths = new Set<number>()
  const niches = new Set<number>()
  const shades = new Set<string | number | undefined>()
  const keeps = new Set<string | number | undefined>()
  const ages = new Set<string | number | undefined>()
  const conditions = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  const cuts = new Set<string | number | undefined>()
  for (let seed = 0; seed < 48; seed++) {
    const p = new IslandPrefab(court, [12, 64, -20], seedHash(`Schattiger Innenhof ${seed}`),
      prefabPalette('temperate', court, seed), () => 60, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const outerX = Number(p.configuration.get('Hofbreite'))
    const outerZ = Number(p.configuration.get('Hoflänge'))
    const pool = Number(p.configuration.get('Becken'))
    const doorX = Number(p.configuration.get('TürX'))
    const doorZ = Number(p.configuration.get('TürZ'))
    const standX = Number(p.configuration.get('StandX'))
    const standZ = Number(p.configuration.get('StandZ'))
    const chestX = Number(p.configuration.get('KistenX'))
    const chestZ = Number(p.configuration.get('KistenZ'))
    const sealed = p.configuration.get('Verschluss') === 'Eichentor'
    widths.add(outerX)
    lengths.add(outerZ)
    niches.add(Number(p.configuration.get('Nischen')))
    shades.add(p.configuration.get('Schatten'))
    keeps.add(p.configuration.get('Fund'))
    ages.add(p.configuration.get('Baualter'))
    conditions.add(p.configuration.get('Erhaltung'))
    seals.add(p.configuration.get('Verschluss'))
    cuts.add(p.configuration.get('Zuschnitt'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (const x of [-2, 2]) for (let z = -outerZ + 2; z <= outerZ - 2; z++) {
      expect(at(x, 1, z)).toBe(Block.Air)
      expect(at(x, 2, z)).toBe(Block.Air)
    }
    for (let z = -pool; z <= pool; z++) expect(at(0, 1, z)).toBe(Block.Water)
    const salonZ = Number(p.configuration.get('SalonZ'))
    expect(at(0, 1, salonZ + 1)).toBe(Block.Air)
    expect(at(0, 1, -outerZ + 2)).toBe(Block.Air)
    expect(at(2, 1, outerZ - 2)).toBe(Block.Air)
    expect(at(standX, 1, standZ)).toBe(Block.Air)
    expect(at(standX, 2, standZ)).toBe(Block.Air)
    const door = at(doorX, 1, doorZ)
    if (sealed) {
      expect(door).toBeGreaterThanOrEqual(Block.OakGate)
      expect(door).toBeLessThan(Block.OakGate + 4)
    } else expect(door).toBe(Block.Air)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.SilverIngot }))
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Block.CeramicJug }))
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.AmberApricots }))
    expect(at(chestX, 1, chestZ)).toBe(Block.Chest)
    expect(at(chestX, 2, chestZ) ?? Block.Air).toBe(Block.Air)
    expect(at(1, 1, 0)).toBe(Block.GlowMoss)
    if (p.configuration.get('Schatten') === 'Myrten') expect(at(-1, 1, pool)).toBe(Block.OliveLeaves)
    if (p.configuration.get('Schatten') === 'Laubengang') expect(at(2, 4, pool)).toBe(Block.CanvasOchre)
    if (p.configuration.get('Schatten') === 'Kreuzgang') {
      expect(at(outerX - 2, 4, -outerZ + 2)).toBe(Block.SlateAshlar)
    }
    if (p.configuration.get('Baualter') === 'Junger Putz') {
      expect(at(outerX, 0, 1 - (outerX % 2))).toBe(Block.Limestone)
    }
    if (p.configuration.get('Erhaltung') !== 'Intakt') expect(at(outerX - 1, 1, outerZ - 2)).toBe(Block.MossCobble)
    expect(Number(p.configuration.get('Räume'))).toBeGreaterThanOrEqual(3)
  }
  expect(widths.size).toBeGreaterThanOrEqual(2)
  expect(lengths.size).toBeGreaterThanOrEqual(2)
  expect(niches).toEqual(new Set([1, 2]))
  expect(shades.size).toBe(3)
  expect(keeps.size).toBe(3)
  expect(ages.size).toBe(2)
  expect(conditions.size).toBe(3)
  expect(seals.size).toBe(2)
  expect(cuts.size).toBe(2)
})
