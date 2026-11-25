import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import court from '../src/world/prefabs/island/definitions/field/court/hof-der-vier-tore'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the four-gate court keeps the front route open and varies the sealed gate and corners', () => {
  const rooms = new Set<number>()
  const seals = new Set<string | number | undefined>()
  const ages = new Set<string | number | undefined>()
  const conditions = new Set<string | number | undefined>()
  for (let seed = 0; seed < 36; seed++) {
    const p = new IslandPrefab(court, [18, 64, 12], seedHash(`Vier Tore ${seed}`),
      prefabPalette('temperate', court, seed), () => 60, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const count = Number(p.configuration.get('Eckräume'))
    rooms.add(count)
    seals.add(p.configuration.get('Verschluss'))
    ages.add(p.configuration.get('Baualter'))
    conditions.add(p.configuration.get('Erhaltung'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    expect(Number(p.configuration.get('Räume'))).toBe(1 + count)
    for (let z = -p.length + 1; z <= p.length; z++) {
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    expect(at(0, 0, 0)).toBe(Block.CompassMosaic)
    const seal = p.configuration.get('Verschluss')
    expect(at(p.width, 1, 0)).toBe(seal === 'Osttor' ? p.writtenBlock(p.world(p.width, 1, 0)) : Block.Air)
    if (seal === 'Osttor') expect(at(p.width, 1, 0)).not.toBe(Block.Air)
    if (seal === 'Hintertor') expect(at(0, 1, -p.length)).not.toBe(Block.Air)
    else expect(at(0, 1, -p.length)).toBe(Block.Air)
    expect(at(-p.width, 1, 0)).toBe(Block.Air)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.CopperIngot }))
    expect(p.chests[0].at).toEqual(p.world(2, 1, 2))
  }
  expect(rooms).toEqual(new Set([2, 3, 4]))
  expect(seals.size).toBe(3)
  expect(ages.size).toBe(2)
  expect(conditions.size).toBe(3)
})
