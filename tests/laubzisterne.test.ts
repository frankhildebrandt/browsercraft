import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import cistern from '../src/world/prefabs/island/definitions/field/well/zisterne-mit-laubdach'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the leaf cistern keeps the path dry and varies the canopy', () => {
  const roofs = new Set<string | number | undefined>()
  const sizes = new Set<string | number | undefined>()
  const keeps = new Set<string | number | undefined>()
  const leaves = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(cistern, [12, 70, -20], seedHash(`Laubzisterne ${seed}`),
      prefabPalette('temperate', cistern, seed), () => 62, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const yard = Number(p.configuration.get('Hoflänge'))
    const tank = Number(p.configuration.get('BeckenX'))
    const doorX = Number(p.configuration.get('TürX'))
    const doorZ = Number(p.configuration.get('TürZ'))
    roofs.add(p.configuration.get('Dach'))
    sizes.add(p.configuration.get('Becken'))
    keeps.add(p.configuration.get('Schöpfseite'))
    leaves.add(p.configuration.get('Laub'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = 1; z <= yard; z++) {
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 0, z)).not.toBe(Block.Water)
    }
    expect(at(tank, 0, 0)).toBe(Block.Water)
    expect(Math.abs(tank)).toBeGreaterThan(2)
    expect(at(doorX, 0, doorZ)).not.toBe(Block.Water)
    if (p.configuration.get('Verschluss') === 'Eichentor') {
      const oak = at(doorX, 1, doorZ) ?? Block.Air
      expect(oak).toBeGreaterThanOrEqual(Block.OakGate)
      expect(oak).toBeLessThan(Block.OakGate + 4)
    } else expect(at(doorX, 1, doorZ)).toBe(Block.Air)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Block.CeramicJug }))
    expect(at(1, 1, 3)).toBe(Block.GlowMoss)
    if (p.configuration.get('Dach') === 'Laubdach' && p.configuration.get('Laub') === 'Frisch') {
      expect(at(tank, 5, 0)).toBe(Block.Leaves)
    }
    if (p.configuration.get('Dach') === 'Offenes Becken') expect(at(tank, 5, 0)).not.toBe(Block.Leaves)
  }
  expect(roofs.size).toBe(3)
  expect(sizes.size).toBe(2)
  expect(keeps.size).toBe(2)
  expect(leaves.size).toBe(3)
  expect(seals.size).toBe(2)
})
