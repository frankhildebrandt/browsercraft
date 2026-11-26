import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import stele from '../src/world/prefabs/island/definitions/field/monument/zwillingsstele'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the twin stelae keep a clear walk and vary their heights and the gate', () => {
  const heights = new Set<string | number | undefined>()
  const keeps = new Set<string | number | undefined>()
  const conditions = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  const cuts = new Set<string | number | undefined>()
  for (let seed = 0; seed < 48; seed++) {
    const p = new IslandPrefab(stele, [12, 64, -20], seedHash(`Zwillingsstele ${seed}`),
      prefabPalette('temperate', stele, seed), () => 60, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const length = Number(p.configuration.get('Hoflänge'))
    const left = Number(p.configuration.get('Linkshöhe'))
    const right = Number(p.configuration.get('Rechtshöhe'))
    const doorX = Number(p.configuration.get('TürX'))
    const doorY = Number(p.configuration.get('TürY'))
    const doorZ = Number(p.configuration.get('TürZ'))
    const chestX = Number(p.configuration.get('KistenX'))
    const chestY = Number(p.configuration.get('KistenY'))
    const chestZ = Number(p.configuration.get('KistenZ'))
    const sealed = p.configuration.get('Verschluss') === 'Eichentor'
    heights.add(p.configuration.get('Höhen'))
    keeps.add(p.configuration.get('Fund'))
    conditions.add(p.configuration.get('Erhaltung'))
    seals.add(p.configuration.get('Verschluss'))
    cuts.add(p.configuration.get('Zuschnitt'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = 1; z <= length; z++) {
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    expect(at(0, 0, 0)).toBe(Block.CompassMosaic)
    expect(at(-2, left, 3)).not.toBe(Block.Air)
    expect(at(2, right, 3)).not.toBe(Block.Air)
    expect(at(-2, left + 1, 3)).toBe(Block.QuartzLantern)
    expect(at(2, right + 1, 3)).toBe(Block.QuartzLantern)
    if (left !== right) expect(left === 6 || right === 6).toBe(true)
    if (sealed) {
      const oak = at(doorX, doorY, doorZ)
      expect(oak).toBeGreaterThanOrEqual(Block.OakGate)
      expect(oak).toBeLessThan(Block.OakGate + 4)
    } else expect(at(doorX, doorY, doorZ)).toBe(Block.Air)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Crystal }))
    expect(at(chestX, chestY, chestZ)).toBe(Block.Chest)
    expect(at(1, 1, 3)).toBe(Block.GlowMoss)
  }
  expect(heights.size).toBe(3)
  expect(keeps.size).toBe(3)
  expect(conditions.size).toBe(3)
  expect(seals.size).toBe(2)
  expect(cuts.size).toBe(2)
})
