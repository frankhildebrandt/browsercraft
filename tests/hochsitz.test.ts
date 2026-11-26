import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import seat, { seatCourse } from '../src/world/prefabs/island/definitions/forest/woodland-hut/hochsitz-am-waldrand'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the high seat keeps the ladder clear and opens one side', () => {
  const rises = new Set<number>()
  const views = new Set<string | number | undefined>()
  const roofs = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(seat, [4, 70, 8], seedHash(`Hochsitz ${seed}`),
      prefabPalette('temperate', seat, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const rise = Number(p.configuration.get('Hoflänge'))
    const top = Number(p.configuration.get('ZielY'))
    const view = p.configuration.get('Blick')
    rises.add(rise)
    views.add(view)
    roofs.add(p.configuration.get('Dach'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    expect(Number(p.configuration.get('Steigung'))).toBeGreaterThanOrEqual(rise)
    for (const step of seatCourse(rise, () => 0)) {
      if (step.z === rise && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, step.deck + 1, step.z)).toBe(Block.Air)
    }
    expect(at(0, top, -1)).toBe(Block.Air)
    expect(at(-1, top, -1)).not.toBe(Block.Air)
    expect(at(0, top - 1, -1)).toBe(Block.Boards)
    if (view === 'Gerade') {
      expect(at(0, top, -2)).toBe(Block.Boards)
      expect(at(0, top + 1, -2)).toBe(Block.Air)
      expect(at(2, top + 1, -1)).toBe(Block.Boards)
    }
    if (view === 'Rechts') {
      expect(at(2, top, -1)).toBe(Block.Boards)
      expect(at(2, top + 1, -1)).toBe(Block.Air)
    }
    if (view === 'Links') {
      expect(at(-2, top, -1)).toBe(Block.Boards)
      expect(at(-2, top + 1, -1)).toBe(Block.Air)
    }
    if (p.configuration.get('Dach') === 'Bretter') expect(at(0, top + 2, -1)).toBe(Block.Boards)
    if (p.configuration.get('Dach') === 'Laub') expect(at(0, top + 2, -1)).toBe(Block.Leaves)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.CliffCapers }))
    expect(at(4, top, -1)).toBe(Block.GlowMoss)
  }
  expect(rises).toEqual(new Set([3, 5, 7]))
  expect(views.size).toBe(3)
  expect(roofs.size).toBe(3)
  expect(seals.size).toBe(2)
})
