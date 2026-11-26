import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import gate, { gateStone, wingHalf } from '../src/world/prefabs/island/definitions/shore/shore-arch/kuestentor'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the coast gate keeps a passage through the seawall and a tin cache', () => {
  const wings = new Set<string>()
  const stones = new Set<string>()
  const beacons = new Set<string>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(gate, [4, 70, 8], seedHash(`Küstentor ${seed}`),
      prefabPalette('suedsee', gate, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const wing = String(p.configuration.get('Flügel')) as 'Kurz' | 'Mittel' | 'Lang'
    const rock = String(p.configuration.get('Stein')) as 'Kalk' | 'Granit' | 'Ziegel'
    const beacon = String(p.configuration.get('Bake'))
    const stone = gateStone(rock)
    const half = wingHalf(wing)
    const sealed = p.configuration.get('Verschluss') === 'Eichentor'
    wings.add(wing)
    stones.add(rock)
    beacons.add(beacon)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (const z of [0, 1, 2, 3, 4]) {
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    if (!sealed) expect(at(0, 1, -1)).toBe(Block.Air)
    expect(at(0, 4, 0)).toBe(stone)
    expect(at(1, 2, 0)).toBe(Block.Air)
    expect(at(2, 2, 0)).toBe(stone)
    expect(at(half, 3, 0)).toBe(stone)
    if (wing !== 'Lang') expect(at(half + 2, 2, 0)).toBeUndefined()
    expect(at(2, 6, 0)).toBe(stone)
    expect(at(0, 5, 0)).toBe(beacon === 'Laterne' ? Block.QuartzLantern : Block.SlateRoof)
    if (beacon === 'Feuer') expect(at(half, 7, 0)).toBe(Block.SeaBeacon)
    expect(at(3, 0, -2)).toBe(Block.Water)
    expect(at(-half, 6, 0)).toBe(Block.GlowMoss)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.TinIngot }))
  }
  expect(wings.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(beacons.size).toBe(3)
  expect(seals.size).toBe(2)
})
