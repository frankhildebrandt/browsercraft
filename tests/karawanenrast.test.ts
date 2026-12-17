import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import court from '../src/world/prefabs/island/definitions/field/court/karawanenrast'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the caravan rest keeps a portal aisle and varies court, rooms, age and wear', () => {
  const widths = new Set<number>()
  const lengths = new Set<number>()
  const rooms = new Set<number>()
  const forms = new Set<string | number | undefined>()
  const keeps = new Set<string | number | undefined>()
  const ages = new Set<string | number | undefined>()
  const conditions = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  const roofs = new Set<string | number | undefined>()
  const cuts = new Set<string | number | undefined>()
  for (let seed = 0; seed < 48; seed++) {
    const p = new IslandPrefab(court, [12, 64, -20], seedHash(`Karawanenrast ${seed}`),
      prefabPalette('temperate', court, seed), () => 60, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const outerZ = Number(p.configuration.get('Hoflänge'))
    const doorZ = Number(p.configuration.get('TürZ'))
    const standX = Number(p.configuration.get('StandX'))
    const standZ = Number(p.configuration.get('StandZ'))
    const chestX = Number(p.configuration.get('KistenX'))
    const chestZ = Number(p.configuration.get('KistenZ'))
    widths.add(Number(p.configuration.get('Hofbreite')))
    lengths.add(outerZ)
    rooms.add(Number(p.configuration.get('Kammern')))
    forms.add(p.configuration.get('Hofmitte'))
    keeps.add(p.configuration.get('Vorrat'))
    ages.add(p.configuration.get('Baualter'))
    conditions.add(p.configuration.get('Erhaltung'))
    seals.add(p.configuration.get('Verschluss'))
    roofs.add(p.configuration.get('Dachdeckung'))
    cuts.add(p.configuration.get('Zuschnitt'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    const gated = p.configuration.get('Verschluss') === 'Steintor' && p.configuration.get('Vorrat') === 'Hinten'
    for (let z = -outerZ + 1; z <= outerZ; z++) {
      const floor = at(0, 1, z)
      expect(at(0, 2, z)).toBe(Block.Air)
      if (gated && z === doorZ) {
        expect(floor).toBeGreaterThanOrEqual(Block.StoneGate)
        expect(floor).toBeLessThan(Block.StoneGate + 4)
      } else expect(floor).toBe(Block.Air)
    }
    expect(at(standX, 1, standZ)).toBe(Block.Air)
    expect(at(standX, 2, standZ)).toBe(Block.Air)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.CopperIngot }))
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Block.Torch }))
    expect(at(chestX, 1, chestZ)).toBe(Block.Chest)
    expect(at(chestX, 2, chestZ) ?? Block.Air).toBe(Block.Air)
    const marker = outerZ - 4
    expect(at(2, 1, marker)).toBe(Block.GlowMoss)
    if (p.configuration.get('Hofmitte') === 'Brunnenhof') expect(at(-2, 1, marker)).toBe(Block.Water)
    else expect(at(-2, 1, marker)).toBe(Block.CeramicJug)
    const openings = []
    for (let z = -outerZ; z <= outerZ; z++) if (at(3, 2, z) === Block.Air && at(3, 1, z) !== undefined) openings.push(z)
    expect(openings.length).toBeGreaterThanOrEqual(Number(p.configuration.get('Kammern')))
    if (p.configuration.get('Baualter') === 'Junger Ziegel') {
      expect(at(Number(p.configuration.get('Hofbreite')), 0, 0)).toBe(Block.FlemishBrick)
    }
    if (p.configuration.get('Erhaltung') === 'Eingestürztes Dach') {
      expect([...p.overview()].some(([, block]) => block === Block.MossCobble)).toBe(true)
    }
    expect(Number(p.configuration.get('Räume'))).toBeGreaterThanOrEqual(4)
  }
  expect(widths.size).toBeGreaterThanOrEqual(2)
  expect(lengths.size).toBeGreaterThanOrEqual(2)
  expect(rooms).toEqual(new Set([2, 3]))
  expect(forms.size).toBe(3)
  expect(keeps.size).toBe(3)
  expect(ages.size).toBe(2)
  expect(conditions.size).toBe(3)
  expect(seals.size).toBe(2)
  expect(roofs.size).toBe(2)
  expect(cuts.size).toBe(2)
})
