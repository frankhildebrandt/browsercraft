import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import garden from '../src/world/prefabs/island/definitions/field/garden/hofgarten'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the court garden keeps a dry cross path and varies beds, age and wear', () => {
  const widths = new Set<number>()
  const lengths = new Set<number>()
  const forms = new Set<string | number | undefined>()
  const keeps = new Set<string | number | undefined>()
  const ages = new Set<string | number | undefined>()
  const conditions = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  const cuts = new Set<string | number | undefined>()
  for (let seed = 0; seed < 48; seed++) {
    const p = new IslandPrefab(garden, [12, 64, -20], seedHash(`Hofgarten ${seed}`),
      prefabPalette('temperate', garden, seed), () => 60, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const outerX = Number(p.configuration.get('Hofbreite'))
    const outerZ = Number(p.configuration.get('Hoflänge'))
    const doorX = Number(p.configuration.get('TürX'))
    const doorZ = Number(p.configuration.get('TürZ'))
    const standX = Number(p.configuration.get('StandX'))
    const standZ = Number(p.configuration.get('StandZ'))
    const chestX = Number(p.configuration.get('KistenX'))
    const chestZ = Number(p.configuration.get('KistenZ'))
    const sealed = p.configuration.get('Verschluss') === 'Eichentor'
    const north = p.configuration.get('Fund') === 'Nord'
    widths.add(outerX)
    lengths.add(outerZ)
    forms.add(p.configuration.get('Beet'))
    keeps.add(p.configuration.get('Fund'))
    ages.add(p.configuration.get('Baualter'))
    conditions.add(p.configuration.get('Erhaltung'))
    seals.add(p.configuration.get('Verschluss'))
    cuts.add(p.configuration.get('Zuschnitt'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = -outerZ + 1; z <= outerZ; z++) {
      expect(at(0, 2, z)).toBe(Block.Air)
      const floor = at(0, 1, z)
      if (sealed && north && z === doorZ) {
        expect(floor).toBeGreaterThanOrEqual(Block.OakGate)
        expect(floor).toBeLessThan(Block.OakGate + 4)
      } else expect(floor).toBe(Block.Air)
    }
    for (let x = 1 - outerX; x <= outerX - 1; x++) {
      const floor = at(x, 1, 0)
      if (sealed && !north && x === doorX) {
        expect(floor).toBeGreaterThanOrEqual(Block.OakGate)
        expect(floor).toBeLessThan(Block.OakGate + 4)
      } else expect(floor).toBe(Block.Air)
      expect(at(x, 2, 0)).toBe(Block.Air)
    }
    expect(at(standX, 1, standZ)).toBe(Block.Air)
    expect(at(standX, 2, standZ)).toBe(Block.Air)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Shovel }))
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Block.CeramicJug }))
    expect(at(chestX, 1, chestZ)).toBe(Block.Chest)
    expect(at(chestX, 2, chestZ) ?? Block.Air).toBe(Block.Air)
    expect(at(1, 1, 2)).toBe(Block.GlowMoss)
    if (p.configuration.get('Beet') === 'Parterre') expect(at(-1, 1, outerZ - 2)).toBe(Block.OliveLeaves)
    if (p.configuration.get('Beet') === 'Laubengang') expect(at(0, 4, outerZ - 3)).toBe(Block.CanvasOchre)
    if (p.configuration.get('Beet') === 'Pavillon') expect(at(3, 3, -outerZ + 3)).toBe(Block.SlateAshlar)
    if (p.configuration.get('Baualter') === 'Junger Putz') expect(at(outerX, 0, 0)).toBe(Block.Limestone)
    if (p.configuration.get('Erhaltung') !== 'Gepflegt') expect(at(outerX - 1, 1, outerZ - 2)).toBe(Block.MossCobble)
    expect(p.configuration.get('Räume')).toBe(3)
  }
  expect(widths.size).toBeGreaterThanOrEqual(2)
  expect(lengths.size).toBeGreaterThanOrEqual(2)
  expect(forms.size).toBe(3)
  expect(keeps.size).toBe(3)
  expect(ages.size).toBe(2)
  expect(conditions.size).toBe(3)
  expect(seals.size).toBe(2)
  expect(cuts.size).toBe(2)
})
