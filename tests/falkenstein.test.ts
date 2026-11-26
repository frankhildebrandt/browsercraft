import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import falcon, { perchCourse } from '../src/world/prefabs/island/definitions/mountain/summit-marker/falkenstein'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the falcon stones leave the path between them open', () => {
  const spans = new Set<number>()
  const perches = new Set<string | number | undefined>()
  const stones = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(falcon, [4, 70, 8], seedHash(`Falkenstein ${seed}`),
      prefabPalette('klippen', falcon, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const span = Number(p.configuration.get('Hoflänge'))
    const perch = p.configuration.get('Sitz')
    const stone = p.configuration.get('Stein') === 'Schiefer' ? Block.SlateAshlar
      : p.configuration.get('Stein') === 'Bruchstein' ? Block.MossCobble : Block.GraniteAshlar
    spans.add(span)
    perches.add(perch)
    stones.add(p.configuration.get('Stein'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    const course = perchCourse(span, () => 0)
    for (const step of course) {
      if (step.z === span && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, step.deck + 1, step.z)).toBe(Block.Air)
      expect(at(0, step.deck, step.z)).toBe(stone)
    }
    const deck = course[course.length - 1].deck
    expect(at(0, deck + 1, 0)).toBe(Block.Air)
    expect(at(-2, deck + 1, 0)).toBe(stone)
    expect(at(2, deck + 1, 0)).toBe(stone)
    if (perch === 'Links höher') expect(at(-2, deck + 5, 0)).toBe(Block.SurveyStone)
    if (perch === 'Rechts höher') expect(at(2, deck + 5, 0)).toBe(Block.SurveyStone)
    if (perch === 'Gleich') expect(at(-2, deck + 4, 0)).toBe(Block.SurveyStone)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Sapphire }))
    expect(at(4, deck + 1, 1)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([4, 6, 8]))
  expect(perches.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(seals.size).toBe(2)
})
