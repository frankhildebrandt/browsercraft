import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import bridge from '../src/world/prefabs/island/definitions/forest/bridge/bruecke-mit-laternen'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the lantern bridge keeps the deck dry and varies the lamps', () => {
  const spans = new Set<number>()
  const widths = new Set<string | number | undefined>()
  const lamps = new Set<string | number | undefined>()
  const beds = new Set<string | number | undefined>()
  const rails = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 160; seed++) {
    const p = new IslandPrefab(bridge, [12, 70, -20], seedHash(`Laternenbrücke ${seed}`),
      prefabPalette('temperate', bridge, seed), () => 62, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const end = Number(p.configuration.get('Hoflänge'))
    spans.add(end * 2 + 1)
    widths.add(p.configuration.get('Stegbreite'))
    lamps.add(p.configuration.get('Laternen'))
    beds.add(p.configuration.get('Bachbett'))
    rails.add(p.configuration.get('Geländer'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = -end; z <= end; z++) {
      expect(at(0, 0, z)).not.toBe(Block.Water)
      if (z === 0 && p.configuration.get('Verschluss') === 'Eichentor') {
        const oak = at(0, 1, 0) ?? Block.Air
        expect(oak).toBeGreaterThanOrEqual(Block.OakGate)
        expect(oak).toBeLessThan(Block.OakGate + 4)
      } else expect(at(0, 1, z)).toBe(Block.Air)
    }
    if (p.configuration.get('Bachbett') === 'Wasserlauf') expect(at(0, -1, 0)).toBe(Block.Water)
    else expect(at(0, -1, 0)).not.toBe(Block.Water)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Block.PaperLantern }))
    expect(at(3, 1, 2)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([7, 9, 11]))
  expect(widths.size).toBe(2)
  expect(lamps.size).toBe(3)
  expect(beds.size).toBe(3)
  expect(rails.size).toBe(2)
  expect(seals.size).toBe(2)
})
