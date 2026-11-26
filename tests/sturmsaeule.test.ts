import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import column, { columnCourse } from '../src/world/prefabs/island/definitions/mountain/summit-marker/sturmsaeule'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the storm column stands beside an open ridge path', () => {
  const spans = new Set<number>()
  const heights = new Set<number>()
  const shafts = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(column, [4, 70, 8], seedHash(`Sturmsäule ${seed}`),
      prefabPalette('klippen', column, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const span = Number(p.configuration.get('Hoflänge'))
    const rise = Number(p.configuration.get('Säule'))
    const shaft = p.configuration.get('Schaft')
    const stone = shaft === 'Schiefer' ? Block.SlateAshlar : shaft === 'Granit' ? Block.GraniteAshlar : Block.BasaltBricks
    const shaftBlock = shaft === 'Schiefer' ? Block.SlateAshlar : shaft === 'Granit' ? Block.GraniteColumn : Block.BasaltColumn
    spans.add(span)
    heights.add(rise)
    shafts.add(shaft)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    const course = columnCourse(span, () => 0)
    for (const step of course) {
      if (step.z === span && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, step.deck + 1, step.z)).toBe(Block.Air)
      expect(at(0, step.deck, step.z)).toBe(stone)
    }
    const deck = course[course.length - 1].deck
    expect(at(0, deck + 1, 0)).toBe(Block.Air)
    expect(at(2, deck + 1, 0)).toBe(shaftBlock)
    expect(at(2, deck + rise, 0)).toBe(shaftBlock)
    expect(at(2, deck + rise + 1, 0)).toBe(Block.GlowMoss)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.StormRivet }))
    expect(at(-4, deck + 1, 1)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([4, 6, 8]))
  expect(heights).toEqual(new Set([5, 7, 9]))
  expect(shafts.size).toBe(3)
  expect(seals.size).toBe(2)
})
