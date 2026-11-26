import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import watch, { watchCourse } from '../src/world/prefabs/island/definitions/forest/woodland-hut/baumwarte'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the tree watch climbs to a clear lookout', () => {
  const rises = new Set<number>()
  const crowns = new Set<string | number | undefined>()
  const posts = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 80; seed++) {
    const p = new IslandPrefab(watch, [4, 70, 8], seedHash(`Baumwarte ${seed}`),
      prefabPalette('temperate', watch, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const rise = Number(p.configuration.get('Hoflänge'))
    const climbed = Number(p.configuration.get('Steigung'))
    const top = Number(p.configuration.get('ZielY'))
    rises.add(rise)
    crowns.add(p.configuration.get('Krone'))
    posts.add(p.configuration.get('Träger'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    expect(climbed).toBeGreaterThanOrEqual(rise)
    const course = watchCourse(rise, () => 0)
    for (const step of course) {
      if (step.z === course[0].z && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, step.deck + 1, step.z)).toBe(Block.Air)
    }
    expect(at(0, top, -2)).toBe(Block.Air)
    expect(at(0, top - 1, -2)).toBe(Block.Boards)
    if (p.configuration.get('Krone') === 'Laub') expect(at(0, top + 2, -1)).toBe(Block.Leaves)
    if (p.configuration.get('Krone') === 'Bretter') expect(at(0, top + 2, -1)).toBe(Block.Boards)
    if (p.configuration.get('Träger') === 'Vier Pfosten') expect(at(2, top, 0)).toBe(Block.Log)
    if (p.configuration.get('Träger') === 'Ein Stamm') expect(at(0, top - 1, -1)).toBe(Block.Log)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Sunpods }))
    expect(at(4, top, -1)).toBe(Block.GlowMoss)
  }
  expect(rises).toEqual(new Set([4, 6, 8]))
  expect(crowns.size).toBe(3)
  expect(posts.size).toBe(3)
  expect(seals.size).toBe(2)
})
