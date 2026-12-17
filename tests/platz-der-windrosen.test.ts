import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import plaza from '../src/world/prefabs/island/definitions/field/monument/platz-der-windrosen'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the wind rose plaza keeps the crossing clear and varies the rose, the find and the gate', () => {
  const forms = new Set<string | number | undefined>()
  const keeps = new Set<string | number | undefined>()
  const ages = new Set<string | number | undefined>()
  const conditions = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  const cuts = new Set<string | number | undefined>()
  const rooms = new Set<number>()
  for (let seed = 0; seed < 48; seed++) {
    const p = new IslandPrefab(plaza, [12, 64, -20], seedHash(`Platz der Windrosen ${seed}`),
      prefabPalette('temperate', plaza, seed), () => 60, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const length = Number(p.configuration.get('Hoflänge'))
    const width = Number(p.configuration.get('Hofbreite'))
    const doorX = Number(p.configuration.get('TürX'))
    const doorY = Number(p.configuration.get('TürY'))
    const doorZ = Number(p.configuration.get('TürZ'))
    const chestX = Number(p.configuration.get('KistenX'))
    const chestY = Number(p.configuration.get('KistenY'))
    const chestZ = Number(p.configuration.get('KistenZ'))
    const sealed = p.configuration.get('Verschluss') === 'Eichentor'
    const form = p.configuration.get('Hof')
    forms.add(form)
    keeps.add(p.configuration.get('Fund'))
    ages.add(p.configuration.get('Baualter'))
    conditions.add(p.configuration.get('Erhaltung'))
    seals.add(p.configuration.get('Verschluss'))
    cuts.add(p.configuration.get('Zuschnitt'))
    rooms.add(Number(p.configuration.get('Räume')))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = 1; z <= length; z++) {
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    expect(at(0, 0, 0)).toBe(Block.CompassMosaic)
    expect(at(2, 1, length - 1)).toBe(Block.BronzeMedallion)
    expect(at(width - 1, 1, 1)).toBe(Block.SurveyStone)
    expect(at(1 - width, 1, 1)).toBe(Block.MemorialFinial)
    if (form === 'Hofrose') expect(at(2, 1, 4)).toBe(p.configuration.get('Baualter') === 'Junger Putz' ? Block.Limestone : Block.FlemishBrick)
    if (form === 'Kuppelrose') expect(at(0, 3, -length)).not.toBe(Block.Air)
    if (form === 'Offene Rose') expect(at(2, 1, 4) ?? Block.Air).toBe(Block.Air)
    if (sealed) {
      const gate = at(doorX, doorY, doorZ)
      expect(gate).toBeGreaterThanOrEqual(Block.OakGate)
      expect(gate).toBeLessThan(Block.OakGate + 4)
    } else expect(at(doorX, doorY, doorZ)).toBe(Block.Air)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Crystal }))
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Block.CompassMosaic }))
    expect(at(chestX, chestY, chestZ)).toBe(Block.Chest)
    expect(at(chestX, chestY + 1, chestZ) ?? Block.Air).toBe(Block.Air)
    expect(at(1, 1, 3)).toBe(Block.GlowMoss)
    if (p.configuration.get('Erhaltung') !== 'Gepflegt') expect(at(width, 1, 2)).toBe(Block.MossCobble)
    expect([2, 3]).toContain(Number(p.configuration.get('Räume')))
  }
  expect(forms.size).toBe(3)
  expect(keeps.size).toBe(3)
  expect(ages.size).toBe(2)
  expect(conditions.size).toBe(3)
  expect(seals.size).toBe(2)
  expect(cuts.size).toBe(2)
  expect(rooms).toEqual(new Set([2, 3]))
})
