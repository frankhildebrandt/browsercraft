import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import hut from '../src/world/prefabs/island/definitions/field/kiln/glashuette'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the glass hut keeps a clear walk and varies the melt, the cooling loft and the gate', () => {
  const forms = new Set<string | number | undefined>()
  const keeps = new Set<string | number | undefined>()
  const ages = new Set<string | number | undefined>()
  const conditions = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  const cuts = new Set<string | number | undefined>()
  const rooms = new Set<number>()
  for (let seed = 0; seed < 48; seed++) {
    const p = new IslandPrefab(hut, [12, 64, -20], seedHash(`Glashütte ${seed}`),
      prefabPalette('temperate', hut, seed), () => 60, undefined, seed % 4)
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
    expect(at(-2, 1, 2)).toBe(Block.WhiteSand)
    expect(at(2, 1, -3)).toBe(Block.Furnace)
    expect(at(1, 1, 2)).toBe(Block.WeatherGlass)
    if (form === 'Schmelze') expect(at(2, 2, -3)).toBe(Block.GlassworksFlue)
    if (form === 'Kühlhaus') expect(at(0, 4, -2)).toBe(Block.WeatherGlass)
    if (form === 'Ablass') expect(at(2, 1, -2)).toBe(Block.GlassworksFlue)
    if (sealed) {
      const gate = at(doorX, doorY, doorZ)
      expect(gate).toBeGreaterThanOrEqual(Block.OakGate)
      expect(gate).toBeLessThan(Block.OakGate + 4)
    } else expect(at(doorX, doorY, doorZ)).toBe(Block.Air)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Glass }))
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Block.WhiteSand }))
    expect(at(chestX, chestY, chestZ)).toBe(Block.Chest)
    expect(at(chestX, chestY + 1, chestZ) ?? Block.Air).toBe(Block.Air)
    expect(at(1, 1, 3)).toBe(Block.GlowMoss)
    if (p.configuration.get('Baualter') === 'Junger Putz' && p.configuration.get('Erhaltung') === 'Gepflegt') {
      expect(at(width, 2, 0)).toBe(Block.Limestone)
    }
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
