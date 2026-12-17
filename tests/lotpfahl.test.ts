import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import pole, { poleHeight } from '../src/world/prefabs/island/definitions/shallows/beacon/lotpfahl'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the sounding pole keeps a jetty walk and a pearl cache beside the post', () => {
  const heights = new Set<string>()
  const marks = new Set<string>()
  const decks = new Set<string>()
  const seals = new Set<string>()
  for (let seed = 0; seed < 48; seed++) {
    const p = new IslandPrefab(pole, [4, 70, 8], seedHash(`Lotpfahl ${seed}`),
      prefabPalette('suedsee', pole, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const tall = poleHeight(String(p.configuration.get('Höhe')) as 'Niedrig' | 'Hoch')
    heights.add(String(p.configuration.get('Höhe')))
    marks.add(String(p.configuration.get('Markierung')))
    decks.add(String(p.configuration.get('Steg')))
    seals.add(String(p.configuration.get('Verschluss')))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = 0; z <= 4; z++) expect(at(0, 1, z)).toBe(Block.Air)
    expect(at(0, 0, 2)).toBe(Block.Dock)
    expect(at(-2, tall + 1, -1)).toBe(Block.SeaBeacon)
    expect(at(-2, 2, -1)).toBe(p.configuration.get('Markierung') === 'Geringelt' ? Block.FlemishBrick : Block.Log)
    expect(at(-2, 3, -1)).toBe(Block.Log)
    expect(at(-1, 1, 0)).toBe(Block.GlowMoss)
    expect(at(2, 1, 2)).toBe(p.configuration.get('Steg') === 'Breit' ? Block.OakFence : undefined)
    if (p.configuration.get('Verschluss') === 'Eichentor') expect(at(0, 1, -1)).toBe(Block.OakGate + (seed % 4) % 2)
    else expect(at(0, 1, -1)).toBe(Block.Air)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.BrinePearl }))
  }
  expect(heights.size).toBe(2)
  expect(marks.size).toBe(2)
  expect(decks.size).toBe(2)
  expect(seals.size).toBe(2)
})
