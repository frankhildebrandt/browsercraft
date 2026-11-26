import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import house, { crownCourse } from '../src/world/prefabs/island/definitions/forest/woodland-hut/bretterhaus-in-den-kronen'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the canopy house keeps the stair and the room clear', () => {
  const rises = new Set<number>()
  const roofs = new Set<string | number | undefined>()
  const rooms = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 80; seed++) {
    const p = new IslandPrefab(house, [4, 70, 8], seedHash(`Bretterhaus ${seed}`),
      prefabPalette('temperate', house, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const rise = Number(p.configuration.get('Hoflänge'))
    const top = Number(p.configuration.get('ZielY'))
    rises.add(rise)
    roofs.add(p.configuration.get('Dach'))
    rooms.add(p.configuration.get('Zimmer'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    expect(Number(p.configuration.get('Steigung'))).toBeGreaterThanOrEqual(rise)
    for (const step of crownCourse(rise, () => 0)) {
      if (step.z === rise && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, step.deck + 1, step.z)).toBe(Block.Air)
    }
    expect(at(0, top, -1)).toBe(Block.Air)
    expect(at(0, top, -2)).toBe(Block.Air)
    expect(at(0, top - 1, -2)).toBe(Block.Boards)
    if (p.configuration.get('Dach') === 'Bretter') expect(at(0, top + 2, -2)).toBe(Block.Boards)
    if (p.configuration.get('Dach') === 'Laub') expect(at(0, top + 2, -2)).toBe(Block.Leaves)
    if (p.configuration.get('Zimmer') === 'Breit') expect(at(2, top, -2)).toBe(Block.Boards)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.CloudHaws }))
    expect(at(4, top, -1)).toBe(Block.GlowMoss)
  }
  expect(rises).toEqual(new Set([4, 6, 8]))
  expect(roofs.size).toBe(3)
  expect(rooms.size).toBe(2)
  expect(seals.size).toBe(2)
})
