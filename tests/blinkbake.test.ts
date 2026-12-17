import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import beacon, { beaconHeight, beaconStone } from '../src/world/prefabs/island/definitions/shallows/beacon/blinkbake'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the blink beacon keeps a dry walk between two posts and a glass cache beside it', () => {
  const spans = new Set<string | number | undefined>()
  const heights = new Set<string | number | undefined>()
  const stones = new Set<string | number | undefined>()
  const lights = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 48; seed++) {
    const p = new IslandPrefab(beacon, [4, 70, 8], seedHash(`Blinkbake ${seed}`),
      prefabPalette('suedsee', beacon, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const stone = beaconStone(String(p.configuration.get('Stein')) as 'Kalk' | 'Basalt' | 'Granit')
    const tall = beaconHeight(String(p.configuration.get('Höhe')) as 'Niedrig' | 'Hoch')
    spans.add(p.configuration.get('Abstand'))
    heights.add(p.configuration.get('Höhe'))
    stones.add(p.configuration.get('Stein'))
    lights.add(p.configuration.get('Feuer'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = -1; z <= 3; z++) expect(at(0, 1, z)).toBe(Block.Air)
    expect(at(1, 1, 2)).toBe(Block.Air)
    expect(at(2, 1, -1)).toBe(stone)
    expect(at(2, tall + 1, -1)).toBe(Block.SeaBeacon)
    expect(at(3, 1, -1)).toBe(p.configuration.get('Abstand') === 'Weit' ? stone : undefined)
    if (p.configuration.get('Feuer') === 'Zwei') expect(at(-2, tall + 1, -1)).toBe(Block.SeaBeacon)
    else expect(at(-2, tall + 1, -1)).toBe(undefined)
    expect(at(2, 2, -1)).toBe(stone)
    expect(at(2, 1, 0)).toBe(Block.GlowMoss)
    if (p.configuration.get('Verschluss') === 'Eichentor') expect(at(0, 1, -2)).toBe(Block.OakGate + (seed % 4) % 2)
    else expect(at(0, 1, -2)).toBe(Block.Air)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Glass }))
  }
  expect([...spans, ...heights, ...stones, ...lights, ...seals].length).toBeGreaterThan(8)
  expect(spans.size).toBe(2)
  expect(heights.size).toBe(2)
  expect(stones.size).toBe(3)
  expect(lights.size).toBe(2)
  expect(seals.size).toBe(2)
})
