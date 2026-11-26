import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import window, { sunAt, sunCourse } from '../src/world/prefabs/island/definitions/mountain/rock-window/sonnenfenster'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the sun window leaves the opening under the lens clear', () => {
  const spans = new Set<number>()
  const rays = new Set<string | number | undefined>()
  const stones = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 80; seed++) {
    const p = new IslandPrefab(window, [4, 70, 8], seedHash(`Sonnenfenster ${seed}`),
      prefabPalette('klippen', window, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const span = Number(p.configuration.get('Hoflänge'))
    const ray = p.configuration.get('Strahlen')
    const stoneName = p.configuration.get('Stein')
    const stone = stoneName === 'Sonnenstein' ? Block.SunstoneBrick : stoneName === 'Marmor' ? Block.MarbleTiles : Block.LimestoneAshlar
    spans.add(span)
    rays.add(ray)
    stones.add(stoneName)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    const course = sunCourse(span, () => 0)
    const station = sunAt(span)
    const deck = course.find(step => step.z === station)!.deck
    expect(station).toBeLessThan(span)
    for (const step of course) {
      if (step.z === span && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, step.deck + 1, step.z)).toBe(Block.Air)
      expect(at(0, step.deck + 2, step.z)).toBe(Block.Air)
    }
    expect(at(2, deck + 1, station)).toBe(stone)
    expect(at(-2, deck + 1, station)).toBe(stone)
    expect(at(0, deck + 3, station)).toBe(Block.Air)
    expect(at(0, deck + 4, station)).toBe(stone)
    expect(at(0, deck + 5, station)).toBe(Block.Sunlens)
    if (ray === 'Vier') {
      expect(at(3, deck + 2, station)).toBe(stone)
      expect(at(3, deck + 4, station)).not.toBe(stone)
      expect(at(0, deck + 6, station)).toBe(stone)
    }
    if (ray === 'Acht') {
      expect(at(3, deck + 1, station)).toBe(stone)
      expect(at(3, deck + 4, station)).toBe(stone)
    }
    if (ray === 'Kranz') {
      expect(at(3, deck + 3, station)).toBe(stone)
      expect(at(2, deck + 5, station)).toBe(stone)
      expect(at(0, deck + 6, station)).not.toBe(stone)
    }
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Sunpods }))
    expect(at(-4, course[course.length - 1].deck + 1, 1)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([4, 6, 8]))
  expect(rays.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(seals.size).toBe(2)
})
