import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import hide from '../src/world/prefabs/island/definitions/forest/woodland-hut/versteck-fuer-vogelbeobachter'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the bird hide keeps a walk up to the viewing slit', () => {
  const lengths = new Set<number>()
  const views = new Set<string | number | undefined>()
  const covers = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 160; seed++) {
    const p = new IslandPrefab(hide, [12, 70, -20], seedHash(`Versteck ${seed}`),
      prefabPalette('temperate', hide, seed), () => 62, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const end = Number(p.configuration.get('Hoflänge'))
    const screen = -end - 1
    lengths.add(end)
    views.add(p.configuration.get('Schlitz'))
    covers.add(p.configuration.get('Tarnung'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = -end; z <= end; z++) {
      expect(at(0, 0, z)).toBe(Block.Boards)
      expect(at(0, 2, z)).toBe(Block.Air)
      if (z === 0 && p.configuration.get('Verschluss') === 'Eichentor') {
        const oak = at(0, 1, 0) ?? Block.Air
        expect(oak).toBeGreaterThanOrEqual(Block.OakGate)
        expect(oak).toBeLessThan(Block.OakGate + 4)
      } else expect(at(0, 1, z)).toBe(Block.Air)
    }
    expect(at(2, 1, 0)).toBe(Block.Boards)
    const view = p.configuration.get('Schlitz')
    if (view === 'Offen') expect(at(0, 1, screen) ?? Block.Air).toBe(Block.Air)
    else {
      expect(at(0, 1, screen)).toBe(Block.Boards)
      expect(at(0, 2, screen)).toBe(Block.Air)
    }
    if (view === 'Schmal') expect(at(1, 2, screen)).toBe(Block.Boards)
    if (view === 'Breit') expect(at(1, 2, screen)).toBe(Block.Air)
    const cover = p.configuration.get('Tarnung')
    if (cover === 'Laub') expect(at(0, 3, 0)).toBe(Block.Leaves)
    if (cover === 'Farn') expect(at(3, 1, 0)).toBe(Block.BogFern)
    if (cover === 'Kahl') expect(at(0, 3, 0) ?? Block.Air).toBe(Block.Air)
    expect(at(-1, 1, end)).toBe(Block.Bench)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.CloudHaws }))
    expect(at(5, 1, 2)).toBe(Block.GlowMoss)
  }
  expect(lengths).toEqual(new Set([2, 3, 4]))
  expect(views.size).toBe(3)
  expect(covers.size).toBe(3)
  expect(seals.size).toBe(2)
})
