import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import pulpit, { pulpitHalf, railBlock, viewBlock } from '../src/world/prefabs/island/definitions/mountain/observatory/aussichtskanzel'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the lookout keeps a railed deck and an open way to the lens', () => {
  const spans = new Set<number>()
  const rails = new Set<string | number | undefined>()
  const views = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 48; seed++) {
    const p = new IslandPrefab(pulpit, [4, 70, 8], seedHash(`Aussichtskanzel ${seed}`),
      prefabPalette('klippen', pulpit, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const w = pulpitHalf(Number(p.configuration.get('Breite')))
    const railName = String(p.configuration.get('Geländer')) as 'Eisen' | 'Stein' | 'Messing'
    const viewName = String(p.configuration.get('Ausblick')) as 'Linse' | 'Fahne' | 'Bank'
    const door = Number(p.configuration.get('TürZ'))
    spans.add(w)
    rails.add(railName)
    views.add(viewName)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = 0; z <= door; z++) {
      if (z === door && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    expect(at(0, 3, -1)).toBe(p.palette.stone)
    expect(at(0, 4, -1)).toBe(viewBlock(viewName))
    expect(at(w, 1, 2)).toBe(railBlock(railName))
    expect(at(-2, 1, 2)).toBe(Block.UpholsteredBench)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Sunprism }))
  }
  expect(spans.size).toBe(2)
  expect(rails.size).toBe(3)
  expect(views.size).toBe(3)
  expect(seals.size).toBe(2)
})
