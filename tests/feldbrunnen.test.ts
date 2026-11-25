import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import well from '../src/world/prefabs/island/definitions/field/well/feldbrunnen'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the field well keeps the path off the shaft and varies the cover', () => {
  const covers = new Set<string | number | undefined>()
  const widths = new Set<number>()
  const depths = new Set<number>()
  const keeps = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 48; seed++) {
    const p = new IslandPrefab(well, [12, 70, -20], seedHash(`Feldbrunnen ${seed}`),
      prefabPalette('temperate', well, seed), () => 62, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const length = Number(p.configuration.get('Hoflänge'))
    const wellX = Number(p.configuration.get('BrunnenX'))
    const depth = Number(p.configuration.get('Schachttiefe'))
    const doorX = Number(p.configuration.get('TürX'))
    const doorZ = Number(p.configuration.get('TürZ'))
    const sealed = p.configuration.get('Verschluss') === 'Eichentor'
    covers.add(p.configuration.get('Überdachung'))
    widths.add(Number(p.configuration.get('Schachtweite')))
    depths.add(depth)
    keeps.add(p.configuration.get('Schöpfseite'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = 1; z <= length; z++) {
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 0, z)).not.toBe(Block.Air)
    }
    expect(at(wellX, -depth, 0)).toBe(Block.Water)
    const mouth = at(wellX, 1, 0) ?? Block.Air
    expect(mouth === Block.Air || (mouth >= Block.OakLadder && mouth < Block.OakLadder + 4)).toBe(true)
    if (sealed) {
      const oak = at(doorX, 1, doorZ)
      expect(oak).toBeGreaterThanOrEqual(Block.OakGate)
      expect(oak).toBeLessThan(Block.OakGate + 4)
    } else expect(at(doorX, 1, doorZ)).toBe(Block.Air)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Rod }))
    expect(at(1, 1, 2)).toBe(Block.GlowMoss)
  }
  expect(covers.size).toBe(3)
  expect(widths).toEqual(new Set([1, 3]))
  expect(depths).toEqual(new Set([3, 4, 5]))
  expect(keeps.size).toBe(2)
  expect(seals.size).toBe(2)
})
