import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import station, { mastDevice, mastRise, mastStone } from '../src/world/prefabs/island/definitions/mountain/observatory/wetterwarte'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the weather station keeps a path under the roof and a mast above it', () => {
  const rises = new Set<string | number | undefined>()
  const devices = new Set<string | number | undefined>()
  const stones = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 48; seed++) {
    const p = new IslandPrefab(station, [4, 70, 8], seedHash(`Wetterwarte ${seed}`),
      prefabPalette('klippen', station, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const riseName = String(p.configuration.get('Mast')) as 'Niedrig' | 'Mittel' | 'Hoch'
    const deviceName = String(p.configuration.get('Gerät')) as 'Fahne' | 'Linse' | 'Laterne'
    const rock = String(p.configuration.get('Stein')) as 'Granit' | 'Schiefer' | 'Ziegel'
    const rise = mastRise(riseName)
    const stone = mastStone(rock)
    const door = Number(p.configuration.get('TürZ'))
    rises.add(riseName)
    devices.add(deviceName)
    stones.add(rock)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = 0; z <= door; z++) {
      if (z === door && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    expect(at(0, 4, 0)).toBe(Block.SlateRoof)
    expect(at(2, rise, -1)).toBe(stone)
    expect(at(2, rise + 1, -1)).toBe(mastDevice(deviceName))
    if (riseName !== 'Hoch') expect(at(2, 9, -1)).not.toBe(mastDevice(deviceName))
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.StormRivet }))
  }
  expect(rises.size).toBe(3)
  expect(devices.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(seals.size).toBe(2)
})
