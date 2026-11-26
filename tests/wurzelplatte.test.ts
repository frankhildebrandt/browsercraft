import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import plate from '../src/world/prefabs/island/definitions/forest/fallen-log/wurzelplatte-im-dickicht'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the root plate keeps a notch through the disk', () => {
  const spans = new Set<number>()
  const plates = new Set<string | number | undefined>()
  const thickets = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 120; seed++) {
    const p = new IslandPrefab(plate, [12, 70, -20], seedHash(`Wurzelplatte ${seed}`),
      prefabPalette('temperate', plate, seed), () => 62, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const end = Number(p.configuration.get('Hoflänge'))
    spans.add(end * 2 + 1)
    plates.add(p.configuration.get('Platte'))
    thickets.add(p.configuration.get('Dickicht'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = -end; z <= end; z++) {
      expect(at(0, 0, z) ?? Block.Air).not.toBe(Block.Air)
      if (z === 0 && p.configuration.get('Verschluss') === 'Eichentor') {
        const oak = at(0, 1, 0) ?? Block.Air
        expect(oak).toBeGreaterThanOrEqual(Block.OakGate)
        expect(oak).toBeLessThan(Block.OakGate + 4)
      } else expect(at(0, 1, z)).toBe(Block.Air)
    }
    const form = p.configuration.get('Platte')
    expect(at(2, 1, form === 'Schräg' ? -end + 1 : -end)).toBe(Block.RootWicker)
    if (form === 'Hoch') expect(at(2, 4, -end)).toBe(Block.RootWicker)
    expect(at(1, 1, form === 'Schräg' ? -end + 1 : -end)).toBe(Block.RootLoam)
    const brush = p.configuration.get('Dickicht')
    if (brush === 'Farne') expect(at(2, 1, 0)).toBe(Block.BogFern)
    if (brush === 'Dornen') expect(at(2, 1, 0)).toBe(Block.MistBerryBramble)
    if (brush === 'Lücke') {
      expect(at(2, 1, 0)).toBe(Block.BogFern)
      expect(at(2, 1, 1) ?? Block.Air).toBe(Block.Air)
    }
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.MistBerries }))
    expect(at(5, 1, 2)).toBe(Block.GlowMoss)
    expect(at(4, 1, 0)).toBe(Block.RootTotem)
  }
  expect(spans).toEqual(new Set([7, 9, 11]))
  expect(plates.size).toBe(3)
  expect(thickets.size).toBe(3)
  expect(seals.size).toBe(2)
})
