import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import cistern from '../src/world/prefabs/island/definitions/field/well/kupferzisterne'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the copper cistern keeps the path dry and varies the tank and the cover', () => {
  const sizes = new Set<string | number | undefined>()
  const covers = new Set<string | number | undefined>()
  const keeps = new Set<string | number | undefined>()
  const conditions = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 48; seed++) {
    const p = new IslandPrefab(cistern, [12, 70, -20], seedHash(`Kupferzisterne ${seed}`),
      prefabPalette('temperate', cistern, seed), () => 62, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const length = Number(p.configuration.get('Hoflänge'))
    const tank = Number(p.configuration.get('BeckenX'))
    const doorX = Number(p.configuration.get('TürX'))
    const doorZ = Number(p.configuration.get('TürZ'))
    const sealed = p.configuration.get('Verschluss') === 'Eichentor'
    const copper = p.configuration.get('Erhaltung') === 'Grünspan' ? Block.OxidizedCopper : Block.StormCopper
    sizes.add(p.configuration.get('Becken'))
    covers.add(p.configuration.get('Abdeckung'))
    keeps.add(p.configuration.get('Schöpfseite'))
    conditions.add(p.configuration.get('Erhaltung'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = 1; z <= length; z++) {
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 0, z)).not.toBe(Block.Water)
    }
    expect(at(tank, 0, 0)).toBe(Block.Water)
    expect(at(doorX, 0, doorZ)).not.toBe(Block.Water)
    if (sealed) {
      const oak = at(doorX, 1, doorZ)
      expect(oak).toBeGreaterThanOrEqual(Block.OakGate)
      expect(oak).toBeLessThan(Block.OakGate + 4)
    } else expect(at(doorX, 1, doorZ)).toBe(Block.Air)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.CopperIngot }))
    expect(at(1, 1, 2)).toBe(Block.GlowMoss)
    expect([Block.StormCopper, Block.OxidizedCopper]).toContain(copper)
  }
  expect(sizes.size).toBe(2)
  expect(covers.size).toBe(2)
  expect(keeps.size).toBe(2)
  expect(conditions.size).toBe(3)
  expect(seals.size).toBe(2)
})
