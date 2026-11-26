import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import trunk from '../src/world/prefabs/island/definitions/forest/fallen-log/schneebruch'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the snow break keeps the trunk walk clear of snow', () => {
  const spans = new Set<number>()
  const snaps = new Set<string | number | undefined>()
  const covers = new Set<string | number | undefined>()
  const keeps = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 160; seed++) {
    const p = new IslandPrefab(trunk, [12, 70, -20], seedHash(`Schneebruch ${seed}`),
      prefabPalette('temperate', trunk, seed), () => 62, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const end = Number(p.configuration.get('Hoflänge'))
    const stubX = Number(p.configuration.get('StumpenX'))
    spans.add(end * 2 + 1)
    snaps.add(p.configuration.get('Bruch'))
    covers.add(p.configuration.get('Schnee'))
    keeps.add(p.configuration.get('Bruchseite'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = -end; z <= end; z++) {
      expect(at(0, 0, z) ?? Block.Air).not.toBe(Block.Air)
      expect(at(0, 0, z)).not.toBe(Block.Snow)
      expect(at(0, 0, z)).not.toBe(Block.Ice)
      if (z === 0 && p.configuration.get('Verschluss') === 'Eichentor') {
        const oak = at(0, 1, 0) ?? Block.Air
        expect(oak).toBeGreaterThanOrEqual(Block.OakGate)
        expect(oak).toBeLessThan(Block.OakGate + 4)
      } else expect(at(0, 1, z)).toBe(Block.Air)
    }
    const cap = p.configuration.get('Schnee') === 'Vereist' ? Block.Ice : Block.Snow
    const top = p.configuration.get('Bruch') === 'Hoher Stumpen' ? 5 : p.configuration.get('Bruch') === 'Schräger Bruch' ? 3 : 2
    expect(at(stubX, top, 1 - end)).toBe(cap)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.SnowLichen }))
    expect(at(3, 1, 2)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([7, 9, 11]))
  expect(snaps.size).toBe(3)
  expect(covers.size).toBe(3)
  expect(keeps.size).toBe(2)
  expect(seals.size).toBe(2)
})
