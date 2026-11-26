import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import watch, { moonFace, moonRadius, moonStone, onCrescent } from '../src/world/prefabs/island/definitions/mountain/observatory/mondwarte'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the moon watch keeps a crescent, a phase and a clear path', () => {
  const rings = new Set<string | number | undefined>()
  const phases = new Set<string | number | undefined>()
  const stones = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 48; seed++) {
    const p = new IslandPrefab(watch, [4, 70, 8], seedHash(`Mondwarte ${seed}`),
      prefabPalette('klippen', watch, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const ring = String(p.configuration.get('Sichel')) as 'Klein' | 'Gross'
    const phase = String(p.configuration.get('Phase')) as 'Voll' | 'Halb' | 'Neu'
    const rock = String(p.configuration.get('Stein')) as 'Marmor' | 'Kalk' | 'Quarz'
    const radius = moonRadius(ring)
    const door = Number(p.configuration.get('TürZ'))
    rings.add(ring)
    phases.add(phase)
    stones.add(rock)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = 2; z <= door; z++) {
      if (z === door && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    expect(at(0, 3, -radius)).toBe(moonFace(phase, 0, 3))
    expect(at(1, 3, -radius)).toBe(moonFace(phase, 1, 3))
    expect(at(-radius, 2, 0)).toBe(moonStone(rock))
    expect(onCrescent(-radius, 0, radius)).toBe(true)
    expect(at(0, 1, radius)).not.toBe(moonStone(rock))
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.SilverIngot }))
  }
  expect(rings.size).toBe(2)
  expect(phases.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(seals.size).toBe(2)
})
