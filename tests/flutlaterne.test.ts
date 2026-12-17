import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import lantern, { tideHeight, tideStone } from '../src/world/prefabs/island/definitions/shallows/beacon/flutlaterne'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the tide lantern keeps a dry walk to the lamp and a rivet cache beside it', () => {
  const heights = new Set<string>()
  const stones = new Set<string>()
  const rings = new Set<string>()
  const seals = new Set<string>()
  for (let seed = 0; seed < 48; seed++) {
    const p = new IslandPrefab(lantern, [4, 70, 8], seedHash(`Flutlaterne ${seed}`),
      prefabPalette('suedsee', lantern, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const stone = tideStone(String(p.configuration.get('Stein')) as 'Kalk' | 'Basalt' | 'Granit')
    const tall = tideHeight(String(p.configuration.get('Höhe')) as 'Niedrig' | 'Hoch')
    heights.add(String(p.configuration.get('Höhe')))
    stones.add(String(p.configuration.get('Stein')))
    rings.add(String(p.configuration.get('Sockel')))
    seals.add(String(p.configuration.get('Verschluss')))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = -1; z <= 3; z++) expect(at(0, 1, z)).toBe(Block.Air)
    expect(at(1, 1, 2)).toBe(Block.Air)
    expect(at(2, 1, 0)).toBe(stone)
    expect(at(2, tall + 1, 0)).toBe(Block.SeaBeacon)
    expect(at(-3, 1, 0)).toBe(p.configuration.get('Sockel') === 'Weit' ? stone : undefined)
    expect(at(2, 2, 0)).toBe(stone)
    expect(at(2, 1, -1)).toBe(Block.GlowMoss)
    if (p.configuration.get('Verschluss') === 'Eichentor') expect(at(0, 1, -2)).toBe(Block.OakGate + (seed % 4) % 2)
    else expect(at(0, 1, -2)).toBe(Block.Air)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.StormRivet }))
  }
  expect(heights.size).toBe(2)
  expect(stones.size).toBe(3)
  expect(rings.size).toBe(2)
  expect(seals.size).toBe(2)
})
