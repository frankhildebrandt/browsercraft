import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import guardian, { guardianCourse, guardianHeights } from '../src/world/prefabs/island/definitions/mountain/summit-marker/gratwaechter'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the ridge guardians leave the path between them open', () => {
  const spans = new Set<number>()
  const watches = new Set<string | number | undefined>()
  const stones = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(guardian, [4, 70, 8], seedHash(`Gratwächter ${seed}`),
      prefabPalette('klippen', guardian, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const span = Number(p.configuration.get('Hoflänge'))
    const watch = String(p.configuration.get('Wache')) as 'Beide' | 'Links' | 'Rechts'
    const stone = p.configuration.get('Stein') === 'Schiefer' ? Block.SlateAshlar
      : p.configuration.get('Stein') === 'Basalt' ? Block.BasaltBricks : Block.GraniteAshlar
    const heights = guardianHeights(watch)
    spans.add(span)
    watches.add(watch)
    stones.add(p.configuration.get('Stein'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    const course = guardianCourse(span, () => 0)
    for (const step of course) {
      if (step.z === span && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, step.deck + 1, step.z)).toBe(Block.Air)
      expect(at(0, step.deck, step.z)).toBe(stone)
    }
    const deck = course[course.length - 1].deck
    expect(at(0, deck + 1, 0)).toBe(Block.Air)
    expect(at(-2, deck + 1, 0)).toBe(stone)
    expect(at(2, deck + 1, 0)).toBe(stone)
    if (heights.left > 1) {
      expect(at(-2, deck + heights.left + 1, 0)).toBe(Block.SurveyStone)
      expect(at(-3, deck + 2, 0)).toBe(stone)
    } else expect(at(-2, deck + 3, 0)).not.toBe(stone)
    if (heights.right > 1) expect(at(2, deck + heights.right + 1, 0)).toBe(Block.SurveyStone)
    else expect(at(2, deck + 3, 0)).not.toBe(stone)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Emerald }))
    expect(at(-4, deck + 1, 1)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([4, 6, 8]))
  expect(watches.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(seals.size).toBe(2)
})
