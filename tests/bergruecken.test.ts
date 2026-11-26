import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import ridge, { ridgeCourse } from '../src/world/prefabs/island/definitions/mountain/wall/bergruecken-der-zinnen'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the ridge wall bends and climbs several metres', () => {
  const rises = new Set<number>()
  const bends = new Set<number>()
  const legs = new Set<number>()
  for (let seed = 0; seed < 80; seed++) {
    const p = new IslandPrefab(ridge, [12, 70, -20], seedHash(`Bergrücken ${seed}`),
      prefabPalette('kronenfall', ridge, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const leg = Number(p.configuration.get('Hoflänge'))
    const rise = Number(p.configuration.get('Anstieg'))
    const climbed = Number(p.configuration.get('Steigung'))
    const angles = Number(p.configuration.get('Winkel'))
    const endX = Number(p.configuration.get('ZielX'))
    const endZ = Number(p.configuration.get('ZielZ'))
    const endY = Number(p.configuration.get('ZielY'))
    const startY = Number(p.configuration.get('LaufY'))
    legs.add(leg)
    rises.add(rise)
    bends.add(angles)
    expect(p.accessPoints.length).toBeGreaterThan(0)
    expect(climbed).toBeGreaterThanOrEqual(rise)
    expect(endY - startY).toBe(climbed)
    expect(endX).toBeGreaterThan(0)
    expect(at(0, startY - 1, 0)).not.toBe(Block.Air)
    expect(at(0, startY, 0)).toBe(Block.Air)
    expect(at(endX, endY - 1, endZ)).not.toBe(Block.Air)
    expect(at(endX, endY, endZ)).toBe(Block.Air)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.StormRivet }))
    const course = ridgeCourse(leg, Number(p.configuration.get('ZielX')), rise,
      angles === 1 ? 'Ein Winkel' : endZ > leg ? 'S-Bogen' : 'Zwei Winkel', () => 0)
    expect(course.some(step => step.x > 0 && step.z !== course[0].z)).toBe(true)
    expect(course[course.length - 1].deck - course[0].deck).toBe(rise)
  }
  expect(legs).toEqual(new Set([18, 26, 34]))
  expect(rises.size).toBe(3)
  expect(bends).toEqual(new Set([1, 2]))
})
