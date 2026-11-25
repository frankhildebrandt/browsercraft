import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import grove from '../src/world/prefabs/island/definitions/forest/grove/pilzinseln-im-moos'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the mushroom islands leave the moss path clear', () => {
  const spans = new Set<number>()
  const islands = new Set<string | number | undefined>()
  const mosses = new Set<string | number | undefined>()
  const fungi = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 160; seed++) {
    const p = new IslandPrefab(grove, [12, 70, -20], seedHash(`Pilzinseln ${seed}`),
      prefabPalette('temperate', grove, seed), () => 62, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const end = Number(p.configuration.get('Hoflänge'))
    spans.add(end * 2 + 1)
    islands.add(p.configuration.get('Inseln'))
    mosses.add(p.configuration.get('Moos'))
    fungi.add(p.configuration.get('Pilze'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    const floor = p.configuration.get('Moos') === 'Trocken' ? Block.RootLoam : Block.MossCobble
    for (let z = -end; z <= end; z++) {
      expect(at(0, 0, z)).toBe(floor)
      if (z === 0 && p.configuration.get('Verschluss') === 'Eichentor') {
        const oak = at(0, 1, 0) ?? Block.Air
        expect(oak).toBeGreaterThanOrEqual(Block.OakGate)
        expect(oak).toBeLessThan(Block.OakGate + 4)
      } else expect(at(0, 1, z)).toBe(Block.Air)
    }
    const cap = p.configuration.get('Pilze') === 'Regale' ? Block.ShelfFungus : Block.VeilMushroom
    expect(at(2, 1, -end + 1)).toBe(cap)
    if (p.configuration.get('Moos') === 'Leuchtend') expect(at(3, 1, -end + 1)).toBe(Block.GlowMoss)
    if (p.configuration.get('Moos') === 'Frisch') expect(at(3, 0, -end + 1)).toBe(Block.MossCobble)
    if (p.configuration.get('Moos') === 'Trocken') expect(at(3, 1, -end + 1) ?? Block.Air).toBe(Block.Air)
    expect(p.configuration.get('Räume')).toBe(p.configuration.get('Inseln') === 'Drei' ? 3
      : p.configuration.get('Inseln') === 'Fünf' ? 5 : 7)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Dewcaps }))
    expect(at(5, 1, 2)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([7, 9, 11]))
  expect(islands.size).toBe(3)
  expect(mosses.size).toBe(3)
  expect(fungi.size).toBe(3)
  expect(seals.size).toBe(2)
})
