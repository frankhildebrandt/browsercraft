import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import marker, { waystoneCourse } from '../src/world/prefabs/island/definitions/mountain/summit-marker/wegstein-am-grat'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the ridge waystone leaves the path open', () => {
  const spans = new Set<number>()
  const marks = new Set<string | number | undefined>()
  const stones = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(marker, [4, 70, 8], seedHash(`Wegstein ${seed}`),
      prefabPalette('klippen', marker, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const span = Number(p.configuration.get('Hoflänge'))
    const mark = p.configuration.get('Mal')
    const stone = p.configuration.get('Stein') === 'Schiefer' ? Block.SlateAshlar
      : p.configuration.get('Stein') === 'Bruchstein' ? Block.MossCobble : Block.GraniteAshlar
    spans.add(span)
    marks.add(mark)
    stones.add(p.configuration.get('Stein'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    const course = waystoneCourse(span, () => 0)
    for (const step of course) {
      if (step.z === span && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, step.deck + 1, step.z)).toBe(Block.Air)
      expect(at(0, step.deck, step.z)).toBe(stone)
    }
    const top = course[course.length - 1].deck
    expect(at(0, top + 1, 0)).toBe(Block.Air)
    if (mark === 'Säule') expect(at(2, top + 1, 0)).toBe(Block.GraniteColumn)
    if (mark === 'Platte') expect(at(2, top + 2, 0)).toBe(Block.SurveyStone)
    if (mark === 'Steinmann') expect(at(2, top + 1, 0)).toBe(stone)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Opal }))
    expect(at(4, top + 1, 0)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([4, 6, 8]))
  expect(marks.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(seals.size).toBe(2)
})
